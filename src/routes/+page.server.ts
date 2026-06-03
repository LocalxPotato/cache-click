import type { PageServerLoad } from "./$types";
import PocketBase from "pocketbase";
import { fallbackProducts, type Product } from "$lib/ProductDatabase";

const DEFAULT_POCKETBASE_URL = "http://127.0.0.1:8090";

let isDbSeeded = false;

export const load: PageServerLoad = async ({ url }) => {
  // Check if a custom PocketBase URL was passed via search query param (for dynamic HUD overrides)
  const hudPbUrl = url.searchParams.get("pb_url");
  const pbUrl = hudPbUrl || DEFAULT_POCKETBASE_URL;

  // Check if developer wants to force reseed the database with high-res files
  const forceReseed = url.searchParams.get("reseed") === "true";

  const pb = new PocketBase(pbUrl);
  let isLive = false;

  // If already seeded on this server instance and not forcing a reseed, bypass all slow DB checks
  if (isDbSeeded && !forceReseed) {
    return {
      products: [],
      isPbLive: true,
      pbUrl
    };
  }

  try {
    // 1. Health check connection with a fast 1000ms fetch timeout to prevent server hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1000);
    const healthUrl = `${pbUrl}/api/health`;
    
    const res = await fetch(healthUrl, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (res.ok) {
      const data = await res.json();
      if (data && data.code === 200) {
        isLive = true;
      }
    }
  } catch (err) {
    console.log(`[PocketBase Server Check] Unreachable or timed out at ${pbUrl}. Falling back to mock catalog.`);
  }

  if (isLive) {
    try {
      // 2. Handle force reseed request
      if (forceReseed) {
        console.log("[PocketBase Server] Reseed query param active. Dropping collections...");
        try {
          try {
            await pb.admins.authWithPassword("admin@modus.local", "modus-admin-pass-123");
          } catch (ae) {
            await pb.admins.authWithPassword("admin@alook.local", "alook-admin-pass-123");
          }
          // Drop reviews and orders first to avoid relation constraint violations
          try {
            await pb.collections.delete("reviews");
            console.log("[PocketBase Server] Collection 'reviews' deleted successfully for reseed.");
          } catch (revDelErr) {
            console.log("[PocketBase Server] Reviews collection deletion skipped or did not exist.");
          }
          try {
            await pb.collections.delete("orders");
            console.log("[PocketBase Server] Collection 'orders' deleted successfully for reseed.");
          } catch (ordDelErr) {
            console.log("[PocketBase Server] Orders collection deletion skipped or did not exist.");
          }
          await pb.collections.delete("products");
          console.log("[PocketBase Server] Collection 'products' deleted successfully for reseed.");
        } catch (e) {
          console.warn("[PocketBase Server] Collections deletion failed or did not exist.", e);
        }
      }

      // 3. Health check products collection for seeding status
      let records: any[] = [];
      try {
        records = await pb.collection("products").getFullList({
          sort: "-created",
          requestKey: null // disable auto-cancellation
        });
      } catch (err) {
        console.log("[PocketBase Server Fetch] products table missing. Commencing auto-migration and seeding...");
      }

      const hasPhone = records.some((r) => r.title === "Modus Phone 1");
      if (records.length === 0 || !hasPhone) {
        console.log("[PocketBase Server] New products (Modus Phone 1) missing or empty database. Commencing automatic reseed...");
        try {
          try {
            await pb.admins.authWithPassword("admin@modus.local", "modus-admin-pass-123");
          } catch (ae) {
            await pb.admins.authWithPassword("admin@alook.local", "alook-admin-pass-123");
          }
          try {
            await pb.collections.delete("reviews");
            console.log("[PocketBase Server] Collection 'reviews' deleted successfully for auto-reseed.");
          } catch (e) {}
          try {
            await pb.collections.delete("orders");
            console.log("[PocketBase Server] Collection 'orders' deleted successfully for auto-reseed.");
          } catch (e) {}
          try {
            await pb.collections.delete("products");
            console.log("[PocketBase Server] Collection 'products' deleted successfully for auto-reseed.");
          } catch (e) {}
        } catch (e) {
          console.warn("[PocketBase Server] Programmatic collections drop failed:", e);
        }
        await performDatabaseSeeding(pb);
      }
      isDbSeeded = true;
    } catch (err) {
      console.log("[PocketBase Server Fetch] Seeding triggered by general error handler...", err);
      await performDatabaseSeeding(pb);
      isDbSeeded = true;
    }
  }

  return {
    products: [], // Return empty array to force initial storefront skeletons on both server and client (perfect hydration!)
    isPbLive: isLive,
    pbUrl
  };
};

async function performDatabaseSeeding(pb: PocketBase): Promise<Product[]> {
  let loggedIn = false;
  const adminEmail = "admin@modus.local";
  const adminPassword = "modus-admin-pass-123";

  // 1. Setup first admin or authenticate with defaults
  try {
    await pb.admins.authWithPassword(adminEmail, adminPassword);
    loggedIn = true;
  } catch (e) {
    // Try fallbacks to migrate from previous brands
    const fallbacks = [
      { email: "admin@alook.local", pass: "alook-admin-pass-123" },
      { email: "admin@aether.local", pass: "aether-admin-pass-123" }
    ];
    for (const fbUser of fallbacks) {
      try {
        await pb.admins.authWithPassword(fbUser.email, fbUser.pass);
        const currentAdmin = pb.authStore.model;
        if (currentAdmin && currentAdmin.id) {
          await pb.admins.update(currentAdmin.id, {
            email: adminEmail,
            password: adminPassword,
            passwordConfirm: adminPassword
          });
          console.log(`[PocketBase Server Seeding Migration] Migrated admin ${fbUser.email} to ${adminEmail}`);
          await pb.admins.authWithPassword(adminEmail, adminPassword);
        }
        loggedIn = true;
        break;
      } catch (err) {
        // ignore and try next
      }
    }

    if (!loggedIn) {
      try {
        // Create first admin (allowed programmatically on an empty local PocketBase)
        await pb.admins.create({
          email: adminEmail,
          password: adminPassword,
          passwordConfirm: adminPassword
        });
        await pb.admins.authWithPassword(adminEmail, adminPassword);
        loggedIn = true;
      } catch (adminErr) {
        console.warn("[PocketBase Seeding] Admin initialization skipped or custom admin already defined.", adminErr);
      }
    }
  }

  if (loggedIn) {
    // 1b. Update users collection API rules to allow public profile views (crucial for reviews expand relation!)
    try {
      await pb.collections.update("users", {
        viewRule: "",
        listRule: ""
      });
      console.log("[PocketBase Seeding] Updated 'users' collection API rules to be publicly viewable.");
    } catch (userRuleErr) {
      console.warn("[PocketBase Seeding] Failed to update 'users' collection API rules:", userRuleErr);
    }

    // 2. Create products collection schema
    let productsCollectionId = "";
    try {
      const createdProdColl = await pb.collections.create({
        name: "products",
        type: "base",
        schema: [
          { name: "title", type: "text", required: true },
          { name: "category", type: "text", required: true },
          { name: "price", type: "number", required: true },
          { name: "rating", type: "number" },
          { name: "shortDescription", type: "text" },
          { name: "description", type: "text" },
          { name: "specifications", type: "json", options: { maxSize: 2097152 } },
          { name: "colors", type: "json", options: { maxSize: 2097152 } },
          { name: "sizes", type: "json", options: { maxSize: 2097152 } },
          { 
            name: "image", 
            type: "file", 
            options: { 
              maxSelect: 1, 
              maxSize: 5242880,
              mimeTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/gif", "image/webp"]
            } 
          },
          { 
            name: "highResImage", 
            type: "file", 
            options: { 
              maxSelect: 1, 
              maxSize: 10485760,
              mimeTypes: ["image/jpeg", "image/png", "image/svg+xml", "image/gif", "image/webp"]
            } 
          }
        ],
        listRule: "", // Public list rule
        viewRule: "", // Public view rule
        createRule: "",
        updateRule: "",
        deleteRule: ""
      });
      productsCollectionId = createdProdColl.id;
      console.log("[PocketBase Seeding] Collection 'products' created successfully.");
    } catch (collErr: any) {
      console.error("[PocketBase Seeding] Collection products schema failed:", JSON.stringify(collErr.response || collErr, null, 2));
      // Try to fetch existing products collection to get its ID
      try {
        const existingProd = await pb.collections.getOne("products");
        productsCollectionId = existingProd.id;
      } catch (getErr) {
        console.error("[PocketBase Seeding] Failed to fetch existing products collection:", getErr);
      }
    }

    // 2b. Create reviews collection schema
    try {
      await pb.collections.create({
        name: "reviews",
        type: "base",
        schema: [
          { name: "product", type: "relation", required: true, options: { maxSelect: 1, collectionId: productsCollectionId, collectionName: "products", cascadeDelete: true } },
          { name: "user", type: "relation", required: true, options: { maxSelect: 1, collectionId: "_pb_users_auth_", collectionName: "users", cascadeDelete: true } },
          { name: "rating", type: "number", required: true },
          { name: "comment", type: "text", required: true },
          { name: "images", type: "file", options: { maxSelect: 5, maxSize: 5242880, mimeTypes: ["image/jpeg", "image/png", "image/webp"] } },
          { name: "history", type: "json", options: { maxSize: 2097152 } }
        ],
        listRule: "", // Public viewable
        viewRule: "", // Public viewable
        createRule: "@request.auth.id != ''", // Must be logged in
        updateRule: "@request.auth.id != '' && @request.auth.id = user", // Must be the owner
        deleteRule: "@request.auth.id != '' && @request.auth.id = user" // Must be the owner
      });
      console.log("[PocketBase Seeding] Collection 'reviews' created successfully.");
    } catch (collErr: any) {
      console.error("[PocketBase Seeding] Collection reviews schema failed:", JSON.stringify(collErr.response || collErr, null, 2));
    }

    // 2d. Create orders collection schema
    try {
      await pb.collections.create({
        name: "orders",
        type: "base",
        schema: [
          { name: "user", type: "relation", required: true, options: { maxSelect: 1, collectionId: "_pb_users_auth_", collectionName: "users", cascadeDelete: true } },
          { name: "items", type: "json", required: true, options: { maxSize: 2097152 } },
          { name: "total", type: "number", required: true },
          { name: "paymentMethod", type: "text", required: true },
          { name: "senderNumber", type: "text", required: true },
          { name: "transactionId", type: "text", required: true },
          { name: "status", type: "select", required: true, options: { maxSelect: 1, values: ["pending_verification", "paid", "dispatched", "completed", "cancelled"] } },
          { name: "shippingName", type: "text", required: true },
          { name: "shippingAddress", type: "text", required: true },
          { name: "shippingPhone", type: "text", required: true }
        ],
        listRule: "@request.auth.id != '' && user = @request.auth.id", // Users can list their own orders
        viewRule: "@request.auth.id != '' && user = @request.auth.id", // Users can view their own orders
        createRule: "@request.auth.id != ''", // Authenticated users can place orders
        updateRule: "", // Admin only updates
        deleteRule: "" // Admin only deletes
      });
      console.log("[PocketBase Seeding] Collection 'orders' created successfully.");
    } catch (collErr: any) {
      console.error("[PocketBase Seeding] Collection 'orders' schema failed:", JSON.stringify(collErr.response || collErr, null, 2));
    }

    // 2c. Register mock users for reviews seeding
    const mockReviewers = [
      { email: "marcus@modus.local", username: "marcusv", name: "Marcus V." },
      { email: "elena@modus.local", username: "elenar", name: "Elena R." },
      { email: "kaelen@modus.local", username: "kaelenj", name: "Kaelen J." }
    ];
    const userIds: string[] = [];
    for (const u of mockReviewers) {
      try {
        const userRecord = await pb.collection("users").create({
          email: u.email,
          emailVisibility: true,
          password: "password123",
          passwordConfirm: "password123",
          username: u.username,
          name: u.name
        });
        userIds.push(userRecord.id);
      } catch (err) {
        // If user already exists, fetch their ID
        try {
          const existing = await pb.collection("users").getFirstListItem(`email='${u.email}'`);
          userIds.push(existing.id);
        } catch (exErr) {
          console.warn(`[Seeding] Failed to create or fetch user: ${u.email}`, exErr);
        }
      }
    }

    // 3. Seed products with local buffer stream downloads of both low-res and high-res files!
    console.log("[PocketBase Seeding] Seeding initial electronics catalog records with separate low-res and high-res files...");
    const pbProductsIds: string[] = [];
    for (const p of fallbackProducts) {
      try {
        // Check if product already exists
        let existingRecord: any = null;
        try {
          existingRecord = await pb.collection("products").getFirstListItem(`title='${p.title.replace(/'/g, "\\'")}'`);
        } catch (err) {
          // Doesn't exist
        }

        if (!existingRecord) {
          // Fetch low-res image file
          const lowResResp = await fetch(p.lowResImage);
          const lowResBuf = await lowResResp.arrayBuffer();
          const lowResFile = new File([lowResBuf], `${p.id}_low.webp`, { type: "image/webp" });

          // Fetch high-res image file
          const highResResp = await fetch(p.highResImage);
          const highResBuf = await highResResp.arrayBuffer();
          const highResFile = new File([highResBuf], `${p.id}_high.webp`, { type: "image/webp" });

          const formData = new FormData();
          formData.append("title", p.title);
          formData.append("category", p.category);
          formData.append("price", String(p.price));
          formData.append("rating", String(p.rating));
          formData.append("shortDescription", p.shortDescription);
          formData.append("description", p.description);
          
          // Generate specs using fallback generator
          const specs = p.specifications || {};
          formData.append("specifications", JSON.stringify(specs));
          if (p.colors) {
            formData.append("colors", JSON.stringify(p.colors));
          }
          if (p.sizes) {
            formData.append("sizes", JSON.stringify(p.sizes));
          }
          formData.append("image", lowResFile);
          formData.append("highResImage", highResFile);

          const created = await pb.collection("products").create(formData);
          pbProductsIds.push(created.id);
        } else {
          pbProductsIds.push(existingRecord.id);
        }
      } catch (seedErr) {
        console.error(`[PocketBase Seeding] Failed to seed product: ${p.title}`, seedErr);
      }
    }

    // 3b. Seed reviews for all products programmatically
    if (userIds.length > 0) {
      console.log("[PocketBase Seeding] Seeding customer reviews for all electronics listings...");
      const reviewsPool = [
        { rating: 5, comment: "Pure industrial perfection. The cyber-minimalist design is a stunning showcase on my concrete desk." },
        { rating: 4, comment: "High technical specs and excellent build. Extremely premium feel, though the shipping box was slightly dented." },
        { rating: 5, comment: "Incredible attention to detail. Performs flawlessly. 100% fits into my monochrome lab setup." },
        { rating: 5, comment: "Exceeded my technical expectations. The metal knurling tactile response is satisfying. Solid design." },
        { rating: 4, comment: "Excellent bandwidth performance and thermal management. Highly recommended for workstation minimalists." }
      ];

      const pbProducts = await pb.collection("products").getFullList();
      for (const prod of pbProducts) {
        const charSum = prod.title.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
        for (let i = 0; i < 2; i++) {
          const userIdx = (charSum + i) % userIds.length;
          const userId = userIds[userIdx];
          const poolIdx = (charSum + i * 2) % reviewsPool.length;
          const item = reviewsPool[poolIdx];

          try {
            // Check if review already exists
            const existingReviews = await pb.collection("reviews").getList(1, 1, {
              filter: `product='${prod.id}' && user='${userId}'`
            });
            if (existingReviews.items.length === 0) {
              await pb.collection("reviews").create({
                product: prod.id,
                user: userId,
                rating: item.rating,
                comment: item.comment,
                history: []
              });
            }
          } catch (revErr) {
            console.warn(`[Seeding] Failed to seed review for product: ${prod.title}`, revErr);
          }
        }
      }
    }

    // 4. Fetch populated records list
    try {
      const records = await pb.collection("products").getFullList({
        sort: "-created",
        requestKey: null
      });

      return records.map(record => {
        const lowResUrl = pb.files.getUrl(record, record.image);
        return {
          id: record.id,
          title: record.title,
          category: record.category,
          price: record.price,
          rating: record.rating || 4.5,
          lowResImage: lowResUrl,
          highResImage: "", // stripped! loaded on-the-go
          shortDescription: record.shortDescription || "",
          description: "", // stripped! loaded on-the-go
          specifications: record.specifications || {},
          colors: record.colors || [],
          sizes: record.sizes || []
        } as Product;
      });
    } catch (err) {
      console.error("[PocketBase Seeding] Failed to fetch products after seeding.", err);
    }
  }

  return fallbackProducts.map(p => ({
    ...p,
    description: "",
    highResImage: ""
  }));
}

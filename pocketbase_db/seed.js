import PocketBase from "pocketbase";

const pb = new PocketBase("http://127.0.0.1:8090");

const fallbackProducts = [
  {
    id: "aether-soundpro",
    title: "Aether SoundPro",
    category: "Audio",
    price: 299.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Pure studio ANC headphones built with titanium-coated dynamic drivers.",
    description: "Experience silence refined. The Aether SoundPro pairs custom hybrid active noise cancellation with 40mm titanium-coated drivers to deliver deep bass and sparkling trebles. Offers a luxurious memory foam seal, up to 60 hours of continuous playback, and rapid USB-C charging that adds 5 hours of power in just 5 minutes."
  },
  {
    id: "novawatch-x",
    title: "NovaWatch X",
    category: "Wearables",
    price: 199.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-thin aerospace titanium smartwatch with a dynamic 120Hz micro-AMOLED.",
    description: "Designed for extreme conditions and daily luxury. The NovaWatch X features an aerospace-grade titanium chassis, a highly responsive always-on micro-AMOLED screen, dual-frequency GPS navigation, heart-rate tracking, blood oxygen monitors, and an impressive 14-day battery life on a single charge."
  },
  {
    id: "iris-glass-2",
    title: "Iris Glass 2",
    category: "Optics",
    price: 499.99,
    rating: 4.9,
    lowResImage: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Next-gen spatial AR glasses weighing under 65 grams.",
    description: "Seamlessly merge digital overlays with your physical environment. Utilizing waveguide optical engines, Iris Glass 2 casts a bright holographic HUD directly in your sight. Includes instant real-time translation, AI voice coaching, spatial audio, and high-fidelity noise-canceling dual microphones."
  },
  {
    id: "velo-charge",
    title: "Velo Charge 3-in-1",
    category: "Accessories",
    price: 89.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1622445262465-2481c4574875?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1622445262465-2481c4574875?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Magnetic wireless charging station crafted with anodized aluminum.",
    description: "Consolidate your charging desk elegantly. The Velo Charge delivers 15W high-speed charging to your phone, smartwatch, and wireless earbuds concurrently. Precision MagSafe alignments are housed inside a solid block of CNC-machined anodized aluminum, featuring soft white ambient glow indicators."
  },
  {
    id: "volt-core-100",
    title: "Volt Core 100",
    category: "Power",
    price: 69.99,
    rating: 4.5,
    lowResImage: "https://images.unsplash.com/photo-1609592424109-dd9892f1b17c?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1609592424109-dd9892f1b17c?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-compact 100W GaN charger with dual USB-C Power Delivery ports.",
    description: "Shrink your laptop brick. Operating on cutting-edge Gallium Nitride (GaN) microchips, the Volt Core 100 provides maximum wattage at a fraction of the thermal footprint. Dynamically divides power between 3 concurrent connections and safeguards against short-circuits or overheating."
  },
  {
    id: "lumen-desk",
    title: "Lumen RGB Deskbar",
    category: "Lighting",
    price: 119.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Asymmetric screen bar with intelligent back-lighting and rhythm syncing.",
    description: "Relieve eye strain with advanced optical layouts. The Lumen Screenbar casts zero reflection on monitors, illuminating only the keyboard area. Features dynamic back-facing LEDs that sync directly with surrounding desktop audio frequencies for immersive gaming and late-night productivity."
  },
  {
    id: "keychronicle",
    title: "KeyChronicle Elite",
    category: "Workstations",
    price: 179.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Aluminum 75% mechanical keyboard with hot-swappable tactile switches.",
    description: "Crafted for coders and writers. KeyChronicle features a solid aluminum frame, hot-swappable switches pre-lubed for signature deep keystroke acoustic pops, fully custom RGB mapping, and cross-platform compatibility (macOS/Windows) with dual wireless/wired options."
  },
  {
    id: "aura-audio",
    title: "Aura Audio Mini",
    category: "Audio",
    price: 139.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-portable water-resistant Hi-Fi speaker with a 360-degree sound dispersion.",
    description: "Compact size that defies acoustic expectations. The Aura Audio Mini utilizes opposing passive radiators to project wide-dispersion audio. Clad in a luxurious dust-proof and water-resistant knit-mesh exterior, it provides up to 20 hours of outdoor sound staging and wireless stereo pairing."
  }
];

async function seed() {
  console.log("Connecting to PocketBase...");
  
  let loggedIn = false;
  const adminEmail = "admin@aether.local";
  const adminPassword = "aether-admin-pass-123";

  // Try to create the admin account
  try {
    await pb.admins.create({
      email: adminEmail,
      password: adminPassword,
      passwordConfirm: adminPassword
    });
    console.log("Successfully created first Admin account!");
  } catch (err) {
    console.log("Admin account already exists or creation skipped.");
  }

  // Auth as Admin
  try {
    await pb.admins.authWithPassword(adminEmail, adminPassword);
    loggedIn = true;
    console.log("Admin authenticated successfully!");
  } catch (err) {
    console.error("Authentication failed. Make sure your PocketBase has no conflicting admins.", err);
    process.exit(1);
  }

  if (loggedIn) {
    // Create products collection if not exists
    try {
      await pb.collections.create({
        name: "products",
        type: "base",
        schema: [
          { name: "title", type: "text", required: true },
          { name: "category", type: "text", required: true },
          { name: "price", type: "number", required: true },
          { name: "rating", type: "number" },
          { name: "shortDescription", type: "text" },
          { name: "description", type: "text" },
          { 
            name: "image", 
            type: "file", 
            options: { 
              maxSelect: 1, 
              maxSize: 5242880
            } 
          }
        ],
        listRule: "",
        viewRule: "",
        createRule: "",
        updateRule: "",
        deleteRule: ""
      });
      console.log("Collection 'products' created successfully!");
    } catch (err) {
      console.log("Collection 'products' already exists.");
    }

    // Check if records already exist
    const existing = await pb.collection("products").getFullList();
    if (existing.length > 0) {
      console.log("Products are already seeded! Total records: " + existing.length);
      process.exit(0);
    }

    // Seed mock data
    console.log("Downloading images and seeding records (this may take a few seconds)...");
    for (const p of fallbackProducts) {
      try {
        console.log(`Downloading and seeding ${p.title}...`);
        const response = await fetch(p.lowResImage);
        const arrayBuffer = await response.arrayBuffer();
        
        // Node File constructor directly with arrayBuffer
        const file = new File([arrayBuffer], `${p.id}.webp`, { type: "image/webp" });

        const formData = new FormData();
        formData.append("title", p.title);
        formData.append("category", p.category);
        formData.append("price", String(p.price));
        formData.append("rating", String(p.rating));
        formData.append("shortDescription", p.shortDescription);
        formData.append("description", p.description);
        formData.append("image", file);

        await pb.collection("products").create(formData);
        console.log(`Seeded: ${p.title}`);
      } catch (err) {
        console.error(`Failed to seed: ${p.title}`, err);
      }
    }

    console.log("PocketBase database successfully seeded and completely configured!");
    process.exit(0);
  }
}

seed().catch(err => {
  console.error("Unexpected error during seeding:", err);
  process.exit(1);
});

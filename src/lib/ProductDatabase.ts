import PocketBase from "pocketbase";

export interface Product {
  id: string;
  title: string;
  category: string;
  subCategory?: string;
  price: number;
  rating: number;
  lowResImage: string;
  highResImage: string;
  shortDescription: string;
  description: string;
  specifications?: Record<string, string>;
  colors?: string[];
  sizes?: string[];
  variantImages?: Record<string, { lowRes: string; highRes: string }>;
}

export interface ReviewHistoryEntry {
  rating: number;
  comment: string;
  images?: string[];
  updatedAt: string;
}

export interface Review {
  id: string;
  product: string;
  user: string;
  expand?: {
    user: {
      name?: string;
      username: string;
      avatar?: string;
    };
  };
  rating: number;
  comment: string;
  images?: string[];
  history?: ReviewHistoryEntry[];
  created: string;
  updated: string;
}

export const fallbackProducts: Product[] = [
  {
    id: "modus-phone-1",
    title: "Modus Phone 1",
    category: "Mobile",
    subCategory: "Smartphones",
    price: 799.99,
    rating: 4.9,
    lowResImage: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Sleek aerospace-grade titanium mobile terminal with high-res micro-OLED display.",
    description: "Architected for fluid spatial processing and peak multi-threaded bandwidth performance. The Modus Phone 1 features a tactile micro-machined titanium rail structure, standard 144Hz high-refresh rate displays, and triple-lens neural optics processors. Optimized with custom power cells that charge up to 50% capacity in under 12 minutes.",
    colors: ["Carbon Black", "Modus White", "Titanium Gray"],
    sizes: ["128GB", "256GB", "512GB"],
    variantImages: {
      "Carbon Black": {
        lowRes: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Modus White": {
        lowRes: "https://images.unsplash.com/photo-1573148195900-7845dcb9b127?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1573148195900-7845dcb9b127?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Titanium Gray": {
        lowRes: "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?auto=format&fit=crop&w=1600&q=80&fm=webp"
      }
    }
  },
  {
    id: "modus-minimal-tee",
    title: "Modus Minimalist Tee",
    category: "Apparel",
    subCategory: "T-Shirts",
    price: 39.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-heavyweight combed organic cotton knit in a relaxed minimal profile.",
    description: "Woven meticulously with 320GSM ultra-dense combed organic cotton threads, offering structured drape lines and luxurious skin comfort. Garment dyed in deep black, crisp white, and laboratory grays. Built to withstand endless wash cycles without shrinking or losing its crisp architectural profile.",
    colors: ["Monochrome Black", "Monochrome White", "Lab Gray"],
    sizes: ["S", "M", "L", "XL"],
    variantImages: {
      "Monochrome Black": {
        lowRes: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Monochrome White": {
        lowRes: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Lab Gray": {
        lowRes: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1600&q=80&fm=webp"
      }
    }
  },
  {
    id: "modus-soundpro",
    title: "Modus SoundPro",
    category: "Audio",
    subCategory: "Headphones",
    price: 299.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Pure studio ANC headphones built with titanium-coated dynamic drivers.",
    description: "Experience silence refined. The Modus SoundPro pairs custom hybrid active noise cancellation with 40mm titanium-coated drivers to deliver deep bass and sparkling trebles. Offers a luxurious memory foam seal, up to 60 hours of continuous playback, and rapid USB-C charging that adds 5 hours of power in just 5 minutes.",
    colors: ["Carbon Black", "Modus White", "Modus Silver"],
    variantImages: {
      "Carbon Black": {
        lowRes: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Modus White": {
        lowRes: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Modus Silver": {
        lowRes: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=1600&q=80&fm=webp"
      }
    }
  },
  {
    id: "novawatch-x",
    title: "NovaWatch X",
    category: "Wearables",
    subCategory: "Smartwatches",
    price: 199.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-thin aerospace titanium smartwatch with a dynamic 120Hz micro-AMOLED.",
    description: "Designed for extreme conditions and daily luxury. The NovaWatch X features an aerospace-grade titanium chassis, a highly responsive always-on micro-AMOLED screen, dual-frequency GPS navigation, heart-rate tracking, blood oxygen monitors, and an impressive 14-day battery life on a single charge.",
    colors: ["Carbon Black", "Titanium Gray"],
    sizes: ["40mm", "44mm"],
    variantImages: {
      "Carbon Black": {
        lowRes: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80&fm=webp"
      },
      "Titanium Gray": {
        lowRes: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=360&q=50&fm=webp",
        highRes: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1600&q=80&fm=webp"
      }
    }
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
    lowResImage: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Magnetic wireless charging station crafted with anodized aluminum.",
    description: "Consolidate your charging desk elegantly. The Velo Charge delivers 15W high-speed charging to your phone, smartwatch, and wireless earbuds concurrently. Precision MagSafe alignments are housed inside a solid block of CNC-machined anodized aluminum, featuring soft white ambient glow indicators."
  },
  {
    id: "volt-core-100",
    title: "Volt Core 100",
    category: "Power",
    price: 69.99,
    rating: 4.5,
    lowResImage: "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=1600&q=80&fm=webp",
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
  },
  {
    id: "cyber-slate",
    title: "CyberSlate Studio",
    category: "Optics",
    price: 349.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-responsive creative slate with 8192 pressure levels and 120Hz tracking.",
    description: "Designed for digital artists and engineers. The CyberSlate Studio features a custom B&W anti-glare active area, high-precision electromagnetic resonance stylus, 8192 levels of pressure sensitivity, up to 60 degrees of tilt detection, and fully customizable express keys for fluid creative workflows."
  },
  {
    id: "hologrid-x",
    title: "HoloGrid Spatial VR",
    category: "Wearables",
    price: 899.99,
    rating: 4.9,
    lowResImage: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1622979135225-d2ba269cf1ac?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Immersive standalone spatial VR headset with dual 4K micro-OLED panels.",
    description: "Step into true spatial environments. The HoloGrid Standalone features high-density micro-OLED displays delivering 4K resolution per eye, inside-out camera tracking, dynamic eye and hand tracking systems, and integrated spatial speakers that map acoustic frequencies to your immediate surroundings."
  },
  {
    id: "mono-synth",
    title: "MonoSynth Tabletop",
    category: "Audio",
    price: 459.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Full-analog monophonic keyboard synthesizer with mechanical keycaps.",
    description: "A gorgeous tabletop performance synthesizer. MonoSynth packs pure analog voltage-controlled oscillators (VCOs), custom low-pass ladder filters, physical mechanical keybeds for tactile keyboard feel, dynamic envelope controls, and step sequencers to engineer bespoke electronic soundscapes."
  },
  {
    id: "apex-blade",
    title: "ApexBlade Gaming Mouse",
    category: "Accessories",
    price: 129.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-lightweight carbon fiber mouse with a 30,000 DPI optical sensor.",
    description: "Engineered for speed and luxury. The ApexBlade mouse features a carbon fiber skeletal design weighing under 49 grams, ultra-precise optical switches rated for 90 million clicks, dual wireless/wired options, and an impressive 30K optical sensor that tracks movements on glass."
  },
  {
    id: "prisma-display",
    title: "Prisma Curved OLED",
    category: "Displays",
    price: 999.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "34-inch ultra-wide 1800R curved gaming monitor with a 240Hz refresh rate.",
    description: "True color in every frame. The Prisma monitor utilizes a high-contrast QD-OLED curved panel, delivering deep monochromatic blacks and brilliant peak white highlights. Includes a blazing fast 0.03ms response time, dual HDMI 2.1 ports, and a sleek, minimal floating stand."
  },
  {
    id: "echo-capsule",
    title: "EchoCapsule Earbuds",
    category: "Audio",
    price: 179.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "True wireless earbuds with adaptive ANC and custom 11mm dynamic drivers.",
    description: "Premium sound in a compact design. EchoCapsule features dynamic active noise cancellation that filters ambient frequencies in real-time. Includes high-fidelity microphone arrays for crystal clear calls, touch control surfaces, and a wireless charging case."
  },
  {
    id: "chassis-one",
    title: "ChassisOne Open Frame",
    category: "Computing",
    price: 249.99,
    rating: 4.5,
    lowResImage: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "CNC-machined anodized aluminum open-air modular PC chassis.",
    description: "The ultimate showcase for desktop hardware. ChassisOne features an open-air structural framework crafted from solid CNC-machined alloy. Fully modular mounting points support custom liquid cooling reservoirs, triple-slot graphics cards, and clean cable routing channels."
  },
  {
    id: "quad-glide",
    title: "QuadGlide Cinema Drone",
    category: "Optics",
    price: 1199.99,
    rating: 4.9,
    lowResImage: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Professional quadcopter equipped with a 3-axis gimbal and 4K camera.",
    description: "Capture the world from premium angles. The QuadGlide cinema drone delivers dual-frequency transmission up to 12km, omnidirectional obstacle sensing, intelligent flight tracking profiles, and 45 minutes of stable flight time on a single battery payload."
  },
  {
    id: "lens-focus",
    title: "LensFocus Mirrorless",
    category: "Optics",
    price: 1399.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Ultra-compact full-frame mirrorless camera with custom B&W picture styles.",
    description: "Designed for street photography and minimal design. LensFocus features a high-density 40MP full-frame CMOS sensor, lightning-fast hybrid autofocus with eye-tracking, integrated B&W cinema processing filters, and classic knurled physical control dials."
  },
  {
    id: "vocal-bar",
    title: "VocalBar Studio Mic",
    category: "Audio",
    price: 219.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Studio condenser microphone with dual-diaphragm cardioid capsule.",
    description: "Broadcast-quality vocals. VocalBar delivers warm, detailed audio reproduction utilizing a custom 34mm gold-sputtered capsule. Includes switchable low-cut filters, a sleek internal shock-mount system, and a robust physical aluminum housing."
  },
  {
    id: "hubs-desk",
    title: "HubsDesk Thunderbolt",
    category: "Accessories",
    price: 149.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Aluminum desktop docking station with dual 4K display support.",
    description: "Expand your workspace connection. The HubsDesk dock features Thunderbolt 4 pass-through charging, dual DisplayPort outputs, high-speed 10Gbps USB data pipelines, dynamic card readers, and robust gigabit ethernet adapters."
  },
  {
    id: "drive-ssd",
    title: "DriveSSD Rugged 2TB",
    category: "Accessories",
    price: 189.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1618424181497-157f25b6ddd5?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1618424181497-157f25b6ddd5?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Waterproof and shockproof external USB-C solid state drive.",
    description: "High-speed storage built for field expeditions. DriveSSD delivers read speeds up to 2000MB/s, IP67 water and dust resistance, a solid rubberized outer core that survives drops from 3 meters, and integrated AES 256-bit hardware encryption."
  },
  {
    id: "melt-solder",
    title: "MeltSolder Precision",
    category: "Computing",
    price: 79.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "USB-C smart soldering iron with OLED screen and temperature regulation.",
    description: "The digital toolkit upgrade. MeltSolder heats to working temperature in under 9 seconds utilizing internal microprocessor heating modules. Features clean OLED menus showing real-time temperature, custom voltage profiles, and dynamic sleep auto-off safeguards."
  },
  {
    id: "light-bulb",
    title: "Lumen Smart Bulb",
    category: "Lighting",
    price: 29.99,
    rating: 4.4,
    lowResImage: "https://images.unsplash.com/photo-1565814636199-ae8133055c1c?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1565814636199-ae8133055c1c?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Thread-enabled smart filament lightbulb with adjustable color temperatures.",
    description: "Retro styling meets spatial smart automation. The Lumen Smart Bulb utilizes smart Thread protocols for instant connectivity. Adjust between deep warm amber glows and stark cool whites, fully dimmable with standard mobile hubs."
  },
  {
    id: "mix-deck",
    title: "MixDeck Analog Mixer",
    category: "Audio",
    price: 279.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "6-channel analog mixing console with USB-C recording interface.",
    description: "Compact desktop interface. MixDeck integrates clean preamps, switchable phantom power, dedicated physical sliders, a 3-band analog equalizer, and a high-resolution 24-bit/192kHz USB audio pipeline for digital podcasting or music creation."
  },
  {
    id: "paper-slab",
    title: "PaperSlab E-Ink Tablet",
    category: "Wearables",
    price: 399.99,
    rating: 4.8,
    lowResImage: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "10.3-inch digital ink paper tablet with textured surface and stylus.",
    description: "Re-engineer note-taking. The PaperSlab replicates the tactile friction of paper utilizing high-contrast E-Ink displays. Fully supports PDF document annotation, handwritten notes cloud synchronization, and outstanding 4-week battery life."
  },
  {
    id: "torque-drill",
    title: "TorqueDrill Smart Driver",
    category: "Computing",
    price: 59.99,
    rating: 4.6,
    lowResImage: "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Precision electric screwdriver with smart torque sensors and shadowless LEDs.",
    description: "Tackle modular repairs elegantly. TorqueDrill features dual physical buttons for direction control, intelligent electronic torque regulators, a shadowless ring LED layout, and a comprehensive kit of 24 S2 steel screwdriver bits."
  },
  {
    id: "lumen-base",
    title: "LumenBase Desk Lantern",
    category: "Lighting",
    price: 99.99,
    rating: 4.5,
    lowResImage: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "CNC-machined aluminum desk lantern with warm ambient dimming.",
    description: "Sculpted minimalist ambient lighting. LumenBase features a solid block alloy frame housing dual light guide plates. Emits soft shadowless illumination, adjustable between active bright task light and cozy dim night profiles."
  },
  {
    id: "desk-mat",
    title: "Modus Wool Deskpad",
    category: "Accessories",
    price: 49.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1616440347437-b1c73416efc2?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1616440347437-b1c73416efc2?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Premium merino wool felt desk organizer and protector pad.",
    description: "Define your workstation beautifully. The Modus Deskpad is crafted from selected 100% natural merino wool felt, offering excellent mouse gliding tracking, soft wrist cushioning support, and an anti-slip natural cork base lining."
  },
  {
    id: "soundbar-mini",
    title: "Soundbar Mini Atmos",
    category: "Audio",
    price: 349.99,
    rating: 4.7,
    lowResImage: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=360&q=50&fm=webp",
    highResImage: "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=1600&q=80&fm=webp",
    shortDescription: "Dolby Atmos compact desk soundbar with integrated subwoofers.",
    description: "Premium spatial theater sound staging. The Soundbar Mini delivers immersive multi-dimensional audio utilizing dual side-firing transducers. Features optical and HDMI eARC connectivity, custom equalizers, and a sleek brushed-aluminum build."
  }
];

const subCategoryMap: Record<string, string> = {
  "modus-phone-1": "Smartphones",
  "modus-minimal-tee": "T-Shirts",
  "modus-soundpro": "Headphones",
  "novawatch-x": "Smartwatches",
  "iris-glass-2": "AR Waveguides",
  "velo-charge": "Chargers",
  "volt-core-100": "Adapters",
  "lumen-desk": "Desk Lights",
  "keychronicle": "Keyboards",
  "aura-audio": "Speakers",
  "cyber-slate": "Drawing Slates",
  "hologrid-x": "VR Headsets",
  "mono-synth": "Synthesizers",
  "apex-blade": "Mice",
  "prisma-display": "Monitors",
  "echo-capsule": "Earbuds",
  "chassis-one": "Cases",
  "quad-glide": "Drones",
  "lens-focus": "Cameras",
  "vocal-bar": "Microphones",
  "hubs-desk": "Docks",
  "drive-ssd": "Storage",
  "melt-solder": "Tools",
  "light-bulb": "Smart Bulbs",
  "mix-deck": "Mixers",
  "paper-slab": "E-Ink Tablets",
  "torque-drill": "Tools",
  "lumen-base": "Lanterns",
  "desk-mat": "Deskpads",
  "soundbar-mini": "Speakers"
};

// Apply subcategories dynamically to mock dataset
fallbackProducts.forEach(p => {
  if (subCategoryMap[p.id]) {
    p.subCategory = subCategoryMap[p.id];
  }
});

export async function fetchPocketBaseProducts(url: string): Promise<{ products: Product[]; isLive: boolean }> {
  const pb = new PocketBase(url);

  try {
    // 1. Health check connection
    const health = await pb.health.check();
    if (!health || health.code !== 200) {
      throw new Error("Unhealthy server");
    }

    // 2. Attempt fetching collections
    try {
      const records = await pb.collection("products").getFullList({
        sort: "-created"
      });

      if (records.length > 0) {
        const pbProducts = records.map(record => {
          return {
            id: record.id,
            title: record.title,
            category: record.category,
            price: record.price,
            rating: record.rating || 4.5,
            lowResImage: record.image ? pb.files.getUrl(record, record.image) : "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=360&q=50",
            highResImage: record.highResImage ? pb.files.getUrl(record, record.highResImage) : "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=1600&q=80",
            shortDescription: record.shortDescription || "",
            description: record.description || "",
            specifications: record.specifications || getFallbackSpecifications(record.id, record.category),
            colors: record.colors || [],
            sizes: record.sizes || []
          } as Product;
        });
        return { products: pbProducts, isLive: true };
      }
    } catch (err) {
      console.log("Collection 'products' is empty or missing. Triggering schema migration...", err);
    }

    // 3. Setup default admin if no admins exist or authenticate with local defaults
    let loggedIn = false;
    const adminEmail = "admin@modus.local";
    const adminPassword = "modus-admin-pass-123";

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
            console.log(`[PocketBase Admin Migration] Migrated admin ${fbUser.email} to ${adminEmail}`);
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
          // Create first admin (allowed programmatically on a completely empty system)
          await pb.admins.create({
            email: adminEmail,
            password: adminPassword,
            passwordConfirm: adminPassword
          });
          await pb.admins.authWithPassword(adminEmail, adminPassword);
          loggedIn = true;
        } catch (adminErr) {
          console.warn("Admin check skipped or custom admin already defined. Proceeding as guest.", adminErr);
        }
      }
    }

    if (loggedIn) {
      // 4. Create base collection schema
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
            { name: "specifications", type: "json", options: { maxSize: 2097152 } },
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
          listRule: "",
          viewRule: "",
          createRule: "",
          updateRule: "",
          deleteRule: ""
        });
        console.log("Collection 'products' created successfully.");
      } catch (collErr) {
        console.log("Collection already exists.", collErr);
      }

      // 5. Seed fallback products into PocketBase
      console.log("Seeding products...");
      for (const p of fallbackProducts) {
        try {
          // Fetch low-res image file
          const lowResResp = await fetch(p.lowResImage);
          const lowResBlob = await lowResResp.blob();
          const lowResFile = new File([lowResBlob], `${p.id}_low.webp`, { type: "image/webp" });

          // Fetch high-res image file
          const highResResp = await fetch(p.highResImage);
          const highResBlob = await highResResp.blob();
          const highResFile = new File([highResBlob], `${p.id}_high.webp`, { type: "image/webp" });

          const formData = new FormData();
          formData.append("title", p.title);
          formData.append("category", p.category);
          formData.append("price", String(p.price));
          formData.append("rating", String(p.rating));
          formData.append("shortDescription", p.shortDescription);
          formData.append("description", p.description);
          formData.append("specifications", JSON.stringify(p.specifications || getFallbackSpecifications(p.id, p.category)));
          formData.append("image", lowResFile);
          formData.append("highResImage", highResFile);

          await pb.collection("products").create(formData);
        } catch (seedErr) {
          console.error(`Failed to seed ${p.title}`, seedErr);
        }
      }

      // Fetch newly seeded list
      const records = await pb.collection("products").getFullList({
        sort: "-created"
      });

      const pbProducts = records.map(record => {
        return {
          id: record.id,
          title: record.title,
          category: record.category,
          price: record.price,
          rating: record.rating || 4.5,
          lowResImage: record.image ? pb.files.getUrl(record, record.image) : "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=360&q=50",
          highResImage: record.highResImage ? pb.files.getUrl(record, record.highResImage) : "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=1600&q=80",
          shortDescription: record.shortDescription || "",
          description: record.description || "",
          specifications: record.specifications || getFallbackSpecifications(record.id, record.category)
        } as Product;
      });

      return { products: pbProducts, isLive: true };
    }
  } catch (err) {
    console.warn("PocketBase server unreachable. Defaulting to local memory catalog.", err);
  }

  return { products: fallbackProducts, isLive: false };
}

// ----------------------------------------------------
// Fallback helper generators for specifications and reviews
// ----------------------------------------------------

export function getFallbackSpecifications(productId: string, category: string): Record<string, string> {
  const defaultSpecs: Record<string, Record<string, string>> = {
    "Audio": {
      "Driver Diameter": "40 mm Dynamic Titanium",
      "Frequency Response": "10 Hz - 40 kHz",
      "Impedance": "32 Ohm",
      "Active Noise Cancelling": "Hybrid ANC (Up to 42dB)",
      "Battery Endurance": "Up to 60 Hours (ANC Off)",
      "Connection Interface": "Bluetooth 5.2 / 3.5mm Jack",
      "Charging Port": "USB-C Fast Charge (10m = 5h)"
    },
    "Wearables": {
      "Display Screen": "1.43-inch Always-on Retina AMOLED",
      "Chassis Material": "Aerospace Grade 5 Titanium",
      "Water Protection": "5ATM IP68 Dustproof",
      "Navigation": "Dual-Band Multi-System GNSS GPS",
      "Health Sensors": "Dynamic Heart Rate, SpO2, Sleep Tracker",
      "Battery Endurance": "Up to 14 Days (Smart Mode)"
    },
    "Optics": {
      "Optical Waveguide": "Diffractive Waveguide Projection",
      "Resolution Display": "Dual 4K Ultra Micro-OLED",
      "Field of View (FOV)": "52 Degrees High Contrast",
      "Camera Trackers": "Omnidirectional Spatial Cameras",
      "Interaction Control": "Dynamic Hand Gesture & Eye Gaze Tracking",
      "Chassis Weight": "Under 65 Grams Ultra Lightweight"
    },
    "Accessories": {
      "Primary Material": "Anodized CNC Aircraft Aluminum",
      "Charging Efficiency": "15W MagSafe Dynamic Charging",
      "Charging Compatibility": "Qi Wireless Certified Devices",
      "Power Input": "USB-C PD 20W Minimum",
      "Indicator Display": "Micro-perforated Ambient LEDs"
    },
    "Lighting": {
      "Light Source": "Asymmetric High-Density CRI>95 LEDs",
      "Luminous Output": "Up to 550 Lumens Adjustable",
      "Color Temperature": "2700K (Warm) - 6500K (Stark White)",
      "Automation Protocol": "Thread Mesh & Bluetooth 5.0",
      "Power Input": "USB-C DC 5V/2A"
    },
    "Workstations": {
      "Chassis Layout": "75% Minimalist Space-saving Form Factor",
      "Frame Material": "CNC Anodized Brushed Aluminum",
      "Switches Type": "Hot-swappable Pre-lubed Tactile Linear",
      "Keycaps Material": "Double-shot PBT Monochromatic",
      "Wireless Interface": "2.4GHz / Bluetooth 5.1 / Wired USB-C",
      "Battery Capacity": "4000mAh Lithium Rechargeable"
    },
    "Computing": {
      "Framework Material": "Anodized CNC Alloy Modular Frame",
      "Chassis Form Factor": "Open-air Structural PC Frame",
      "Liquid Cooling Support": "Dual 240mm / Single 360mm Radiator",
      "Graphics Card Clearance": "Up to 340mm Triple-slot GPU",
      "Power Supply Form": "Standard ATX / SFX Compact Support"
    },
    "Displays": {
      "Panel Technology": "Quantum Dot OLED (QD-OLED) Curved 1800R",
      "Screen Real-Estate": "34-inch 21:9 Ultrawide WQHD",
      "Display Refresh": "240Hz Ultra-smooth Gaming Refresh",
      "Response Delay": "0.03ms Grey-to-Grey Instancy",
      "Input Ports": "HDMI 2.1 / DisplayPort 1.4 / USB-C PD 90W",
      "Stark Contrast Ratio": "1,000,000:1 Monochromatic True Blacks"
    }
  };

  const categorySpecs = defaultSpecs[category] || defaultSpecs["Accessories"];
  
  // Custom tweaks based on product ID to make specs feel highly specific
  if (productId.includes("rugged")) {
    return {
      ...categorySpecs,
      "Chassis Protective": "Mil-Spec Shockproof Rubberized Core",
      "IP Rating": "IP67 Waterproof & Dustproof",
      "Transfer Throughput": "Up to 2000 MB/s High Speed"
    };
  }
  if (productId.includes("soldering") || productId.includes("drill") || productId.includes("torque")) {
    return {
      "Microprocessor Core": "32-bit Smart RISC Processor",
      "Display Readout": "0.96-inch High Contrast Monochromatic OLED",
      "Heater Output Power": "65W Smart USB-C PD Input",
      "Thermal Regulation": "100°C - 450°C Smart Temperature Feed",
      "Safety Protection": "Dynamic Sleep Auto-Off & Over-temp Protect",
      "Active Bit Profiles": "24 Magnetic S2 Steel Sockets Included"
    };
  }

  return categorySpecs;
}

export function getFallbackReviews(productId: string): Review[] {
  const reviewsPool = [
    { user: "Marcus V.", rating: 5, comment: "Pure industrial perfection. The cyber-minimalist design is a stunning showcase on my concrete desk.", dateOffset: 2 },
    { user: "Elena R.", rating: 4, comment: "High technical specs and excellent build. Extremely premium feel, though the shipping box was slightly dented.", dateOffset: 5 },
    { user: "Kaelen J.", rating: 5, comment: "Incredible attention to detail. Performs flawlessly. 100% fits into my monochrome lab setup.", dateOffset: 8 },
    { user: "Sora M.", rating: 5, comment: "Exceeded my technical expectations. The metal knurling tactile response is satisfying. Solid design.", dateOffset: 12 },
    { user: "Diana L.", rating: 4, comment: "Excellent bandwidth performance and thermal management. Highly recommended for workstation minimalists.", dateOffset: 15 }
  ];

  // Pick 3 reviews based on product ID hash to keep them diverse
  const reviews: Review[] = [];
  const charSum = productId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  
  for (let i = 0; i < 3; i++) {
    const poolIndex = (charSum + i) % reviewsPool.length;
    const item = reviewsPool[poolIndex];
    
    // Create date relative to "now"
    const date = new Date();
    date.setDate(date.getDate() - item.dateOffset);
    const dateStr = date.toISOString().split("T")[0];

    reviews.push({
      id: `${productId}-rev-${i}`,
      product: productId,
      user: `seeded-user-${poolIndex}`,
      expand: {
        user: {
          name: item.user,
          username: item.user.toLowerCase().replace(" ", "")
        }
      },
      rating: item.rating,
      comment: item.comment,
      images: [],
      history: [],
      created: `${dateStr}T10:00:00.000Z`,
      updated: `${dateStr}T10:00:00.000Z`
    });
  }

  return reviews;
}

// Self-initialize fallback products specifications
for (const p of fallbackProducts) {
  p.specifications = getFallbackSpecifications(p.id, p.category);
}

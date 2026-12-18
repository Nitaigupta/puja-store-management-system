import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Store from "./models/Store.js";
import Product from "./models/Product.js";
import Inventory from "./models/Inventory.js";
import Order from "./models/Order.js";
import Alert from "./models/Alert.js";
import Suggestion from "./models/Suggestion.js";
import { runScan } from "./services/alerts.js";

// Small repeatable random generator so the demo data is the same on every run
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const img = (t) =>
  `https://placehold.co/600x450/F7E7C1/5B1A18?text=${encodeURIComponent(t)}`;
const P = (name, category, price, unit, description) => ({
  name,
  category,
  price,
  unit,
  description,
  image: img(name),
});

const products = [
  P(
    "Brass Diya",
    "Diyas & Lamps",
    120,
    "piece",
    "Hand-finished brass diya for daily aarti and festivals.",
  ),
  P(
    "Clay Diya Set",
    "Diyas & Lamps",
    80,
    "set of 12",
    "Traditional earthen diyas, pre-soaked and ready to light.",
  ),
  P(
    "Cotton Wicks (Batti)",
    "Diyas & Lamps",
    30,
    "pack of 100",
    "Long-burning cotton wicks for diyas.",
  ),
  P(
    "Sandalwood Incense Sticks",
    "Incense & Dhoop",
    90,
    "pack",
    "Slow-burning chandan agarbatti with a soft, natural fragrance.",
  ),
  P(
    "Camphor (Kapoor) Tablets",
    "Incense & Dhoop",
    60,
    "50 g",
    "Pure camphor tablets for aarti.",
  ),
  P(
    "Dhoop Sticks",
    "Incense & Dhoop",
    70,
    "pack of 20",
    "Thick dhoop sticks that fill the room with aroma.",
  ),
  P(
    "Roli (Kumkum)",
    "Pooja Essentials",
    25,
    "50 g",
    "Fine red roli for tilak and puja.",
  ),
  P(
    "Akshat (Rice for Puja)",
    "Pooja Essentials",
    40,
    "250 g",
    "Unbroken, clean rice for puja offerings.",
  ),
  P(
    "Moli (Kalava)",
    "Pooja Essentials",
    20,
    "roll",
    "Sacred red-yellow thread for rituals.",
  ),
  P(
    "Gangajal",
    "Pooja Essentials",
    55,
    "250 ml",
    "Sealed Gangajal for purification and puja.",
  ),
  P(
    "Havan Samagri",
    "Havan Items",
    150,
    "500 g",
    "Herbal blend for havan, with traditional ingredients.",
  ),
  P(
    "Havan Kund (Copper)",
    "Havan Items",
    650,
    "piece",
    "Compact copper havan kund for home use.",
  ),
  P(
    "Mango Wood Samidha",
    "Havan Items",
    100,
    "500 g",
    "Dry mango wood sticks for havan.",
  ),
  P(
    "Brass Ganesh Idol",
    "Idols & Frames",
    799,
    "piece",
    "Detailed brass Ganesh idol, 5 inch.",
  ),
  P(
    "Laxmi-Ganesh Photo Frame",
    "Idols & Frames",
    349,
    "piece",
    "Framed Laxmi-Ganesh picture for Diwali puja.",
  ),
  P(
    "Panchmukhi Rudraksha Mala",
    "Malas & Accessories",
    260,
    "piece",
    "108-bead rudraksha mala for japa.",
  ),
  P(
    "Puja Thali Set (Steel)",
    "Puja Thali & Vessels",
    499,
    "set",
    "Steel thali set with katori, diya holder, and bell.",
  ),
  P(
    "Brass Puja Bell (Ghanti)",
    "Puja Thali & Vessels",
    320,
    "piece",
    "Clear-toned brass bell with Nandi on top.",
  ),
];

const REGIONS = [
  {
    state: "Uttar Pradesh",
    code: "up",
    zone: "North",
    cities: [
      ["Lucknow", "226"],
      ["Kanpur", "208"],
      ["Varanasi", "221"],
    ],
  },
  {
    state: "Delhi",
    code: "dl",
    zone: "North",
    cities: [
      ["New Delhi", "110"],
      ["Dwarka", "111"],
      ["Rohini", "112"],
    ],
  },
  {
    state: "Rajasthan",
    code: "rj",
    zone: "North",
    cities: [
      ["Jaipur", "302"],
      ["Jodhpur", "342"],
      ["Udaipur", "313"],
    ],
  },
  {
    state: "Maharashtra",
    code: "mh",
    zone: "West",
    cities: [
      ["Mumbai", "400"],
      ["Pune", "411"],
      ["Nagpur", "440"],
    ],
  },
  {
    state: "Gujarat",
    code: "gj",
    zone: "West",
    cities: [
      ["Ahmedabad", "380"],
      ["Surat", "395"],
      ["Vadodara", "390"],
    ],
  },
  {
    state: "West Bengal",
    code: "wb",
    zone: "East",
    cities: [
      ["Kolkata", "700"],
      ["Howrah", "711"],
      ["Siliguri", "734"],
    ],
  },
  {
    state: "Bihar",
    code: "br",
    zone: "East",
    cities: [
      ["Patna", "800"],
      ["Gaya", "823"],
      ["Muzaffarpur", "842"],
    ],
  },
  {
    state: "Tamil Nadu",
    code: "tn",
    zone: "South",
    cities: [
      ["Chennai", "600"],
      ["Coimbatore", "641"],
      ["Madurai", "625"],
    ],
  },
  {
    state: "Karnataka",
    code: "ka",
    zone: "South",
    cities: [
      ["Bengaluru", "560"],
      ["Mysuru", "570"],
      ["Mangaluru", "575"],
    ],
  },
  {
    state: "Telangana",
    code: "ts",
    zone: "South",
    cities: [
      ["Hyderabad", "500"],
      ["Warangal", "506"],
      ["Karimnagar", "505"],
    ],
  },
];
const HOT = [
  "Clay Diya Set",
  "Cotton Wicks (Batti)",
  "Camphor (Kapoor) Tablets",
  "Sandalwood Incense Sticks",
  "Havan Samagri",
];
const LOW_STATES = ["Bihar", "Uttar Pradesh"]; // demo: these run short on festival items
const SURPLUS_STATES = ["Gujarat", "Maharashtra"]; // demo: these hold spare stock to transfer

await mongoose.connect(process.env.MONGO_URI);
await Promise.all(
  [Product, Store, Inventory, Order, Alert, Suggestion].map((m) =>
    m.deleteMany({}),
  ),
);
await User.deleteMany({ email: /@pujastore\.com$/ });

const prods = await Product.insertMany(products);
const stores = [];
for (const r of REGIONS)
  for (const [city, prefix] of r.cities)
    stores.push(
      await Store.create({
        name: `${city} Store`,
        code: `${city.replace(/\s/g, "").slice(0, 3).toUpperCase()}-${prefix}`,
        state: r.state,
        zone: r.zone,
        city,
        address: `Main market, ${city}`,
        pincodePrefixes: [prefix],
      }),
    );

const invDocs = [];
for (const s of stores)
  for (const p of prods) {
    const hot = HOT.includes(p.name);
    let quantity = ri(25, 120);
    if (hot && LOW_STATES.includes(s.state)) quantity = ri(0, 9);
    if (hot && SURPLUS_STATES.includes(s.state)) quantity = ri(180, 320);
    invDocs.push({
      store: s._id,
      state: s.state,
      zone: s.zone,
      product: p._id,
      quantity,
      reorderLevel: ri(10, 20),
    });
  }
await Inventory.insertMany(invDocs);

const hash = (pw) => bcrypt.hash(pw, 10);
// Staff accounts: one super admin, a regional manager for EVERY state, a store manager for EVERY store
const slug = (t) => t.toLowerCase().replace(/[^a-z]/g, "");
const staffHash = await hash("manager123");
const accounts = [
  {
    name: "Super Admin",
    email: "admin@pujastore.com",
    password: await hash("admin123"),
    role: "super_admin",
  },
];
for (const r of REGIONS)
  accounts.push({
    name: `${r.state} Regional Manager`,
    email: `${r.code}.manager@pujastore.com`,
    password: staffHash,
    role: "regional_manager",
    states: [r.state],
  });
for (const s of stores)
  accounts.push({
    name: `${s.city} Store Manager`,
    email: `${slug(s.city)}.manager@pujastore.com`,
    password: staffHash,
    role: "store_manager",
    store: s._id,
  });
await User.create(accounts);
const customer = await User.create({
  name: "Demo Customer",
  email: "customer@pujastore.com",
  password: await hash("customer123"),
  role: "customer",
});

// 30 days of history so the reports and the forecasts have something to work with
const weights = prods.map((p) => (HOT.includes(p.name) ? 4 : 1));
const pick = () => {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < prods.length; i++) {
    r -= weights[i];
    if (r <= 0) return prods[i];
  }
  return prods[0];
};
const orders = [];
for (let day = 0; day < 30; day++)
  for (const s of stores) {
    const busy = LOW_STATES.includes(s.state) ? 5 : 3;
    for (let n = ri(0, busy); n > 0; n--) {
      const chosen = new Map();
      for (let k = ri(1, 3); k > 0; k--) {
        const p = pick();
        chosen.set(String(p._id), p);
      }
      const items = [...chosen.values()].map((p) => ({
        product: p._id,
        name: p.name,
        price: p.price,
        qty:
          HOT.includes(p.name) && LOW_STATES.includes(s.state)
            ? ri(2, 5)
            : ri(1, 3),
      }));
      const createdAt = new Date(Date.now() - day * 864e5 - ri(0, 20) * 36e5);
      const statuses = ["Placed", "Packed", "Shipped"];
      orders.push({
        user: customer._id,
        store: s._id,
        storeName: s.name,
        state: s.state,
        zone: s.zone,
        items,
        total: items.reduce((t, i) => t + i.price * i.qty, 0),
        address: {
          name: "Demo Customer",
          phone: "9999999999",
          line: "Demo address",
          city: s.city,
          pincode: `${s.pincodePrefixes[0]}001`,
        },
        paymentMethod: "COD",
        status: day < 2 ? statuses[ri(0, 2)] : "Delivered",
        createdAt,
        updatedAt: createdAt,
      });
    }
  }
await Order.collection.insertMany(orders); // raw insert keeps the back-dated createdAt

const result = await runScan();
console.log(
  `Seeded ${prods.length} products, ${stores.length} stores in ${REGIONS.length} states, ${orders.length} orders.`,
);
console.log("Scan result:", result);
console.log("\nLOGINS (all passwords below)");
console.log("  Super admin (all India):    admin@pujastore.com / admin123");
console.log("  Regional managers (manager123):");
for (const r of REGIONS)
  console.log(`    ${r.state.padEnd(14)} ${r.code}.manager@pujastore.com`);
console.log(
  "  Store managers (manager123): <city>.manager@pujastore.com, e.g. lucknow.manager, patna.manager, ahmedabad.manager",
);
console.log("  Customer: customer@pujastore.com / customer123\n");
console.log(
  "Try pincodes: 226001 (Lucknow), 800001 (Patna), 380001 (Ahmedabad), 400001 (Mumbai)",
);
await mongoose.disconnect();

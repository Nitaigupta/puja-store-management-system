import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "./models/User.js";
import Store from "./models/Store.js";
import Product from "./models/Product.js";
import Inventory from "./models/Inventory.js";

const REGIONS = [
  {
    state: "Uttar Pradesh",
    code: "up",
    zone: "North",
    cities: [
      ["Lucknow", "226"],
      ["Kanpur", "208"],
      ["Varanasi", "221"],
      ["Ghaziabad", "201"],
      ["Muzaffarnagar", "251"],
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

const slug = (city) => city.toLowerCase().replace(/[^a-z]/g, "");

async function setup() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const products = await Product.find();

    if (!products.length) {
      throw new Error(
        "No products found. Add products before creating store inventory.",
      );
    }

    const managerPassword = await bcrypt.hash("manager123", 10);

    let storesCreated = 0;
    let storesExisting = 0;
    let managersCreated = 0;
    let inventoryCreated = 0;

    // 1. Create or verify regional managers
    for (const region of REGIONS) {
      const email = `${region.code}.manager@pujastore.com`;

      const result = await User.updateOne(
        { email },
        {
          $set: {
            role: "regional_manager",
            states: [region.state],
          },
          $setOnInsert: {
            name: `${region.state} Regional Manager`,
            email,
            password: managerPassword,
          },
        },
        { upsert: true },
      );

      if (result.upsertedCount) {
        managersCreated++;
        console.log("Regional manager created:", email);
      }
    }

    // 2. Create or verify all stores
    for (const region of REGIONS) {
      for (const [city, prefix] of region.cities) {
        const storeCode = `${city.replace(/\s/g, "").slice(0, 3).toUpperCase()}-${prefix}`;

        const store = await Store.findOneAndUpdate(
          { code: storeCode },
          {
            $setOnInsert: {
              name: `${city} Store`,
              code: storeCode,
              state: region.state,
              zone: region.zone,
              city,
              address: `Main market, ${city}`,
              pincodePrefixes: [prefix],
              active: true,
            },
          },
          {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true,
          },
        );

        if (store.createdAt?.getTime() === store.updatedAt?.getTime()) {
          storesCreated++;
        } else {
          storesExisting++;
        }

        // 3. Create or update the individual store manager
        const email = `${slug(city)}.manager@pujastore.com`;

        const manager = await User.updateOne(
          { email },
          {
            $set: {
              role: "store_manager",
              store: store._id,
            },
            $setOnInsert: {
              name: `${city} Store Manager`,
              email,
              password: managerPassword,
            },
          },
          { upsert: true },
        );

        if (manager.upsertedCount) {
          managersCreated++;
          console.log("Store manager created:", email);
        }

        // 4. Create missing inventory records.
        const inventoryOperations = products.map((product) => ({
          updateOne: {
            filter: {
              store: store._id,
              product: product._id,
            },
            update: {
              $setOnInsert: {
                store: store._id,
                state: region.state,
                zone: region.zone,
                product: product._id,
                quantity: 50,
                reorderLevel: 10,
              },
            },
            upsert: true,
          },
        }));

        const inventoryResult = await Inventory.bulkWrite(inventoryOperations, {
          ordered: false,
        });

        inventoryCreated += inventoryResult.upsertedCount || 0;

        console.log(`Store checked: ${city} (${region.state}) | ${email}`);
      }
    }

    console.log("\n================================");
    console.log("DATABASE SETUP COMPLETED");
    console.log("================================");
    console.log("Configured states:", REGIONS.length);
    console.log(
      "Configured stores:",
      REGIONS.reduce((sum, r) => sum + r.cities.length, 0),
    );
    console.log("New store managers:", managersCreated);
    console.log("New inventory records:", inventoryCreated);

    console.log("\nALL STORE MANAGERS");
    for (const region of REGIONS) {
      for (const [city] of region.cities) {
        console.log(`${city}: ${slug(city)}.manager@pujastore.com`);
      }
    }

    console.log("\nPassword for newly created staff: manager123");
    console.log("Regional manager accounts use the same password.");
  } catch (error) {
    console.error("SETUP ERROR:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

setup();

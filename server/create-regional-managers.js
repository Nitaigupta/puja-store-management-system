import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

const regions = [
  { state: "Uttar Pradesh", code: "up" },
  { state: "Delhi", code: "dl" },
  { state: "Rajasthan", code: "rj" },
  { state: "Maharashtra", code: "mh" },
  { state: "Gujarat", code: "gj" },
  { state: "West Bengal", code: "wb" },
  { state: "Bihar", code: "br" },
  { state: "Tamil Nadu", code: "tn" },
  { state: "Karnataka", code: "ka" },
  { state: "Telangana", code: "ts" },
];

async function createManagers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const password = await bcrypt.hash("manager123", 10);

    for (const region of regions) {
      const email = `${region.code}.manager@pujastore.com`;

      const result = await User.updateOne(
        { email },
        {
          $setOnInsert: {
            name: `${region.state} Regional Manager`,
            email,
            password,
            role: "regional_manager",
            states: [region.state],
          },
        },
        { upsert: true },
      );

      if (result.upsertedCount === 1) {
        console.log(`CREATED: ${email}`);
      } else {
        console.log(`ALREADY EXISTS: ${email}`);
      }
    }

    console.log("\nRegional manager accounts checked successfully!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    await mongoose.disconnect();
  }
}

createManagers();

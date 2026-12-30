import app from "./app";
import config from "./app/config";
import mongoose from "mongoose";
import { runSeeds } from "./app/utils/seed";

async function main() {
  try {
    await mongoose.connect(config.database_url as string);
    await runSeeds();
    app.listen(config.port, () => {
      console.log(`app listening on port ${config.port}`);
    });
  } catch (err) {
    console.log(err);
  }
}
main();

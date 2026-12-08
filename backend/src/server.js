import "dotenv/config";
import app from "./app.js";
import connectToDatabase from "./config/db.js";

const port = process.env.PORT || 5000;

async function startServer() {
  await connectToDatabase();

  app.listen(port, () => {
    console.log(`Backend server is running on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error("Could not start the backend server:", error.message);
  process.exit(1);
});

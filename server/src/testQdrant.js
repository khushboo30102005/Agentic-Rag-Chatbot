import qdrantClient from "./config/qdrant.js";

async function testConnection() {
    try {
        const response = await qdrantClient.getCollections();

        console.log("Qdrant connection successful!");
        console.log("Collections:", response.collections);

    } catch (error) {
        console.error("Qdrant connection failed:");
        console.error(error.message);
    }
}

testConnection();
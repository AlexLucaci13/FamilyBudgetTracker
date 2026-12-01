const { BlobServiceClient } = require("@azure/storage-blob");
const crypto = require("crypto");

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const service = BlobServiceClient.fromConnectionString(connectionString);
const container = service.getContainerClient(process.env.AZURE_STORAGE_CONTAINER || "receipts");

async function createBlob() {
  await container.createIfNotExists();
}

async function uploadReceipt(file) {
  const month = new Date().toISOString().slice(0, 7);
  const name = `${month}/${crypto.randomUUID()}`;

  await container.getBlockBlobClient(name).uploadData(file.buffer, {
    blobHTTPHeaders: { blobContentType: file.mimetype },
  });
  return name;
}

async function downloadReceipt(name) {
  const res = await container.getBlobClient(name).download();
  return {
    stream: res.readableStreamBody,
    contentType: res.contentType,
  };
}

async function deleteReceipt(name) {
  await container.getBlobClient(name).deleteIfExists();
}

async function verifyBlob() {
  return container.exists();
}

module.exports = { createBlob, uploadReceipt, downloadReceipt, deleteReceipt, verifyBlob };

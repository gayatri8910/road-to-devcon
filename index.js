require("dotenv").config();

const apiKey = process.env.ALCHEMY_API_KEY;
const rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`;

async function rpc(method, params = []) {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method,
      params,
    }),
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.result;
}

async function main() {
  const latestBlock = await rpc("eth_blockNumber");
  const block = await rpc("eth_getBlockByNumber", [latestBlock, true]);

  const timestamp = parseInt(block.timestamp, 16);
  const date = new Date(timestamp * 1000);

  console.log("");
  console.log("========================================");
  console.log("        ETHEREUM BLOCK READER");
  console.log("========================================");
  console.log("");
  console.log("Block Number :", parseInt(block.number, 16));
  console.log("Block Hash   :", block.hash);
  console.log("Timestamp    :", date.toISOString());
  console.log("Transactions :", block.transactions.length);
  console.log("Gas Used     :", parseInt(block.gasUsed, 16));
  console.log("Gas Limit    :", parseInt(block.gasLimit, 16));
  console.log(
    "Base Fee     :",
    block.baseFeePerGas
      ? parseInt(block.baseFeePerGas, 16)
      : "N/A"
  );
  console.log("");
  console.log("========================================");
}

main().catch((error) => {
  console.error("Error:", error.message);
});

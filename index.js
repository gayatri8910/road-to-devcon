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
  const latestBlockNumber = await rpc("eth_blockNumber");

  const block = await rpc(
    "eth_getBlockByNumber",
    [latestBlockNumber, true]
  );

  console.log("");
  console.log("========================================");
  console.log("       FIRST TRANSACTION");
  console.log("========================================");
  console.log("");

  const tx = block.transactions[0];

  console.log("Hash       :", tx.hash);
  console.log("From       :", tx.from);
  console.log("To         :", tx.to);
  console.log("Value (hex):", tx.value);
  console.log("Gas        :", tx.gas);
  console.log("Gas Price  :", tx.gasPrice);
  console.log("Input Data :", tx.input);

  console.log("");
  console.log("========================================");
  const receipt = await rpc("eth_getTransactionReceipt", [tx.hash]);

  console.log("");
  console.log("TRANSACTION RECEIPT");
  console.log("Status      :", receipt.status);
  console.log("Gas Used    :", parseInt(receipt.gasUsed, 16));
  console.log("Log Count   :", receipt.logs.length);
    if (receipt.logs.length === 0) {
    console.log("No event logs - simple ETH transfer.");
  }
  console.log("");
  console.log("DECODED EVENTS");

  const transferTopic =
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

  receipt.logs.slice(0, 5).forEach((log, index) => {
    if (log.topics[0] === transferTopic && log.topics.length >= 3) {
      const from = "0x" + log.topics[1].slice(26);
      const to = "0x" + log.topics[2].slice(26);
      const amount = BigInt(log.data);

      console.log("");
      console.log(`Transfer ${index + 1}`);
      console.log("Token :", log.address);
      console.log("From  :", from);
      console.log("To    :", to);
      console.log("Amount:", amount.toString());
    }
  });
}

main().catch((error) => {
  console.error("Error:", error.message);
});

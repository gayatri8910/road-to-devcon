require("dotenv").config();

const apiKey = process.env.ALCHEMY_API_KEY;
const rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`;

async function rpc(method, params = []) {
  console.log("RPC:", method);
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

function shortAddress(address) {
  if (!address) return "Unknown";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

async function main() {
const inputHash = process.argv[2];

let tx;
let receipt;

if (inputHash) {
  console.log("Using provided transaction hash...");

  tx = await rpc("eth_getTransactionByHash", [inputHash]);
  receipt = await rpc("eth_getTransactionReceipt", [inputHash]);

  if (!tx) {
    throw new Error("Transaction not found.");
  }
} else {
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

  tx = null;

for (const candidate of block.transactions) {
  const receipt = await rpc("eth_getTransactionReceipt", [candidate.hash]);

  if (receipt.logs && receipt.logs.length > 0) {
    tx = candidate;
    break;
  }
}

if (!tx) {
  throw new Error("No transaction with event logs found in this block.");
}
}

  console.log("Hash       :", tx.hash);
  console.log("From       :", tx.from);
  console.log("To         :", tx.to);
  console.log("Value (hex):", tx.value);
  console.log("Gas        :", tx.gas);
  console.log("Gas Price  :", tx.gasPrice);
  console.log("Input Data :", tx.input);

  console.log("");
  console.log("========================================");
   receipt = await rpc("eth_getTransactionReceipt", [tx.hash]);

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

    const tokens = {
    "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2": {
      symbol: "WETH",
      decimals: 18,
    },
    "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48": {
      symbol: "USDC",
      decimals: 6,
    },"0xdac17f958d2ee523a2206206994597c13d831ec7": {
  symbol: "USDT",
  decimals: 6,
},
"0x2260fac5e5542a773aa44fbcfedf7c193bc2c599": {
  symbol: "WBTC",
  decimals: 8,
},
  };
  async function getTokenMetadata(address) {
    const symbolData = await rpc("eth_call", [
      {
        to: address,
        data: "0x95d89b41",
      },
      "latest",
    ]);

    const decimalsData = await rpc("eth_call", [
      {
        to: address,
        data: "0x313ce567",
      },
      "latest",
    ]);

    let symbol = address;
    let decimals = 0;

    if (symbolData && symbolData !== "0x") {
      const hex = symbolData.slice(2);
      const length = parseInt(hex.slice(64, 128), 16);
      const bytes = hex.slice(128, 128 + length * 2);
      symbol = Buffer.from(bytes, "hex").toString("utf8");
    }

    if (decimalsData && decimalsData !== "0x") {
      decimals = parseInt(decimalsData, 16);
    }

    return { symbol, decimals };
  }
  const transferTopic =
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

    let index = 0;

for (const log of receipt.logs) {
  index++;
    if (log.topics[0] === transferTopic && log.topics.length >= 3) {
      const from = "0x" + log.topics[1].slice(26);
      const to = "0x" + log.topics[2].slice(26);
const rawAmount = BigInt(log.data);

let token = tokens[log.address.toLowerCase()];

if (!token) {
  token = await getTokenMetadata(log.address);
  tokens[log.address.toLowerCase()] = token;
}
let amount = rawAmount.toString();

if (token) {
  amount = Number(rawAmount) / 10 ** token.decimals;
}

      console.log("");
      console.log(`Transfer ${index }`);
      console.log("Token :",token ? token.symbol : log.address);
      console.log("From  :", from);
      console.log("To    :", to);
      console.log("Amount:",  amount, token ? token.symbol : "");
    }
  }
  console.log("");
  console.log("TRANSACTION STORY");
  console.log("=================");

  const transfers = [];

  receipt.logs.forEach((log) => {
    if (log.topics[0] === transferTopic && log.topics.length >= 3) {
      const from = "0x" + log.topics[1].slice(26);
      const to = "0x" + log.topics[2].slice(26);

         const rawAmount = BigInt(log.data || "0x0");
      const token = tokens[log.address.toLowerCase()];

      let amount = rawAmount.toString();

      if (token) {
        amount = Number(rawAmount) / 10 ** token.decimals;
      }

      transfers.push({
        from,
        to,
        token: token ? token.symbol : log.address,
        amount,
      });
    }
  });

  console.log("Transfers detected:", transfers.length);

  for (const transfer of transfers) {
    console.log("");
    console.log(
  `${shortAddress(transfer.from)} sent ${transfer.amount} ${transfer.token} to ${shortAddress(transfer.to)}`
    );
  }
}

main().catch((error) => {
  console.error("Error:", error.message);
});

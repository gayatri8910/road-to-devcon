require("dotenv").config();

const apiKey = process.env.ALCHEMY_API_KEY;

if (!apiKey) {
  throw new Error("ALCHEMY_API_KEY is missing from .env");
}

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

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.result;
}

function validateAddress(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function shortAddress(address) {
  if (!address) return "Unknown";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

const categories = [
  "external",
  "internal",
  "erc20",
  "erc721",
  "erc1155",
];

async function getAllTransfers(params) {
  const allTransfers = [];
  let pageKey = undefined;

  do {
    const request = {
      fromBlock: "0x0",
      toBlock: "latest",
      category: categories,
      withMetadata: true,
      maxCount: "0x3e8",
      ...params,
    };

    if (pageKey) {
      request.pageKey = pageKey;
    }

      console.log("Requesting Alchemy transfers...");
const result = await rpc("alchemy_getAssetTransfers", [request]);
console.log("Alchemy response received.");

    if (result && Array.isArray(result.transfers)) {
      allTransfers.push(...result.transfers);
    }

    pageKey = result ? result.pageKey : undefined;
  } while (pageKey);

  return allTransfers;
}

function transferType(transfer) {
  if (transfer.category) {
    return transfer.category.toUpperCase();
  }

  return "UNKNOWN";
}

function formatAmount(transfer) {
  if (transfer.value !== undefined && transfer.value !== null) {
    return `${transfer.value} ${transfer.asset || "ETH"}`;
  }

  if (transfer.rawContract?.value) {
    return transfer.rawContract.value;
  }

  return "0";
}

function formatTransfer(transfer, walletAddress) {
  const from = transfer.from || "Unknown";
  const to = transfer.to || "Unknown";

  const isIncoming =
    to.toLowerCase() === walletAddress.toLowerCase();

  const direction = isIncoming ? "RECEIVED" : "SENT";

  const timestamp =
    transfer.metadata?.blockTimestamp || "Unknown time";

  const type = transferType(transfer);

  const asset = transfer.asset || "ETH";

  let details = "";

  if (type === "ERC721" || type === "ERC1155") {
    details = `Token ID: ${transfer.erc721TokenId || transfer.erc1155Metadata?.[0]?.tokenId || "Unknown"}`;
  }

  return {
    timestamp,
    direction,
    type,
    asset,
    amount: formatAmount(transfer),
    from,
    to,
    details,
    blockNum: transfer.blockNum || "",
    hash: transfer.hash || "",
  };
}

async function main() {
  const address = process.argv[2];

  if (!address) {
    throw new Error(
      "Please provide an Ethereum wallet address.\n\nExample:\nnode index.js 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
    );
  }

  if (!validateAddress(address)) {
    throw new Error(`Invalid Ethereum address: ${address}`);
  }

  console.log("");
  console.log("==============================================");
  console.log("          ETHEREUM WALLET ACTIVITY");
  console.log("==============================================");
  console.log("");
  console.log("Wallet:", address);
  console.log("");
  console.log("Fetching outgoing transfers...");

  const outgoing = await getAllTransfers({
    fromAddress: address,
  });

  console.log(`Outgoing transfers found: ${outgoing.length}`);
  console.log("");
  console.log("Fetching incoming transfers...");

  const incoming = await getAllTransfers({
    toAddress: address,
  });

  console.log(`Incoming transfers found: ${incoming.length}`);
  console.log("");

  const merged = [...outgoing, ...incoming];

  const uniqueTransfers = [];
  const seen = new Set();

  for (const transfer of merged) {
    const key = [
      transfer.hash || "",
      transfer.category || "",
      transfer.from || "",
      transfer.to || "",
      transfer.asset || "",
      transfer.erc721TokenId || "",
      JSON.stringify(transfer.erc1155Metadata || ""),
    ].join("|");

    if (!seen.has(key)) {
      seen.add(key);
      uniqueTransfers.push(transfer);
    }
  }

  uniqueTransfers.sort((a, b) => {
    const timeA = new Date(
      a.metadata?.blockTimestamp || 0
    ).getTime();

    const timeB = new Date(
      b.metadata?.blockTimestamp || 0
    ).getTime();

    return timeB - timeA;
  });

  console.log("==============================================");
  console.log("             WALLET ACTIVITY");
  console.log("==============================================");
  console.log("");
  console.log(
    `Total unique transfers: ${uniqueTransfers.length}`
  );
  console.log("");

  for (const transfer of uniqueTransfers) {
    const item = formatTransfer(transfer, address);

    console.log("----------------------------------------------");
    console.log(item.timestamp);
    console.log(`${item.direction} ${item.type}`);
    console.log(`Asset    : ${item.asset}`);
    console.log(`Amount   : ${item.amount}`);
    console.log(`From     : ${shortAddress(item.from)}`);
    console.log(`To       : ${shortAddress(item.to)}`);

    if (item.details) {
      console.log(item.details);
    }

    if (item.hash) {
      console.log(`Tx       : ${item.hash}`);
    }

    console.log("");
  }

  console.log("==============================================");
  console.log("End of wallet activity");
  console.log("==============================================");
}

main().catch((error) => {
  console.error("");
  console.error("Error:", error.message);
  process.exit(1);
});

require("dotenv").config();

const apiKey = process.env.ALCHEMY_API_KEY;

async function getLatestBlock() {
  const response = await fetch(
    `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_blockNumber",
        params: []
      })
    }
  );

  const data = await response.json();

  console.log("Latest Ethereum block:", data.result);
}

getLatestBlock();

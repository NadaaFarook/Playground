import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_ENVIRONMENT, getEnvironmentConfig } from "./bridge/config.js";
import { buildBridgeRoutes, serializeEnvironment } from "./bridge/routes.js";

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const ethersDistDir = path.join(__dirname, "..", "node_modules", "ethers", "dist");

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function sendJson(response, statusCode, payload, headOnly = false) {
  const body = headOnly
    ? ""
    : JSON.stringify(
        payload,
        (_, value) => (typeof value === "bigint" ? value.toString() : value),
        2
      );

  if (!response.headersSent) {
    response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  }

  if (!response.writableEnded) {
    response.end(body);
  }
}

async function sendFile(response, filePath, headOnly = false) {
  try {
    const extension = path.extname(filePath);
    const content = await fs.readFile(filePath);
    response.writeHead(200, { "Content-Type": contentTypes[extension] || "application/octet-stream" });
    response.end(headOnly ? "" : content);
  } catch (error) {
    sendJson(response, 404, { error: "Static asset not found" }, headOnly);
  }
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;

      if (body.length > 1_000_000) {
        reject(new Error("Request body too large"));
      }
    });

    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON body"));
      }
    });

    request.on("error", reject);
  });
}

async function fetchJson(url, options = {}, timeoutMs = 12_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(options.headers || {})
      }
    });

    const text = await response.text();
    let payload = null;

    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (error) {
        payload = { raw: text };
      }
    }

    if (!response.ok) {
      const error = new Error(`Request failed with status ${response.status}`);
      error.statusCode = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

function getFeesUrl(environment, sourceDomain, destinationDomain, destinationKey) {
  const config = getEnvironmentConfig(environment);
  const url = new URL(`${config.circleApiBaseUrl}/v2/burn/USDC/fees/${sourceDomain}/${destinationDomain}`);
  url.searchParams.set("forward", "true");

  if (destinationKey === "hypercore") {
    url.searchParams.set("hyperCoreDeposit", "true");
  }

  return url.toString();
}

async function fetchFeeEntries(environment, sourceDomain, destinationDomain, destinationKey) {
  const url = getFeesUrl(environment, sourceDomain, destinationDomain, destinationKey);
  return fetchJson(url);
}

async function checkHyperCoreRecipient(environment, recipient) {
  if (environment !== "testnet") {
    return { exists: true };
  }

  const config = getEnvironmentConfig(environment);

  try {
    const payload = await fetchJson(config.hyperliquidInfoApiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        type: "userRole",
        user: recipient
      })
    });

    return {
      exists: payload !== null,
      payload
    };
  } catch (error) {
    return {
      exists: null,
      error: error.message
    };
  }
}

async function handleRoutesRequest(response, request) {
  const payload = await readJsonBody(request);
  const environment = payload.environment || DEFAULT_ENVIRONMENT;
  const config = getEnvironmentConfig(environment);
  const sourceChain = config.chains[payload.sourceKey];
  const destinationKey = payload.destinationKey;

  if (!sourceChain) {
    sendJson(response, 400, { error: "Unsupported source chain." });
    return;
  }

  let feeEntries = [];
  let hyperCoreStatus = null;

  if (payload.destinationKey === "hypercore" && payload.recipient) {
    hyperCoreStatus = await checkHyperCoreRecipient(environment, payload.recipient);
  }

  if (payload.sourceKey === "base") {
    feeEntries = await fetchFeeEntries(environment, sourceChain.domain, config.chains.hyperevm.domain, destinationKey);
  }

  const routes = buildBridgeRoutes({
    environment,
    sourceKey: payload.sourceKey,
    destinationKey: payload.destinationKey,
    amount: payload.amount,
    recipient: payload.recipient,
    destinationDex: payload.destinationDex,
    connectedAddress: payload.connectedAddress,
    feeEntries,
    hyperCoreStatus
  });

  sendJson(response, 200, {
    environment: serializeEnvironment(environment),
    routes,
    hyperCoreStatus
  });
}

async function handleCctpStatusRequest(response, request) {
  const payload = await readJsonBody(request);
  const environment = payload.environment || DEFAULT_ENVIRONMENT;
  const config = getEnvironmentConfig(environment);

  if (!payload.transactionHash) {
    sendJson(response, 400, { error: "transactionHash is required." });
    return;
  }

  const url = new URL(`${config.circleApiBaseUrl}/v2/messages`);
  url.searchParams.set("transactionHash", payload.transactionHash);

  const status = await fetchJson(url.toString());
  sendJson(response, 200, status);
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const isGetLike = request.method === "GET" || request.method === "HEAD";
  const headOnly = request.method === "HEAD";

  try {
    if (isGetLike && url.pathname === "/") {
      await sendFile(response, path.join(publicDir, "index.html"), headOnly);
      return;
    }

    if (isGetLike && (url.pathname === "/styles.css" || url.pathname === "/app.js")) {
      await sendFile(response, path.join(publicDir, url.pathname.slice(1)), headOnly);
      return;
    }

    if (isGetLike && url.pathname === "/vendor/ethers.umd.min.js") {
      await sendFile(response, path.join(ethersDistDir, "ethers.umd.min.js"), headOnly);
      return;
    }

    if (isGetLike && url.pathname === "/health") {
      sendJson(response, 200, { ok: true, service: "bridge-router" }, headOnly);
      return;
    }

    if (isGetLike && url.pathname === "/api/config") {
      const environment = url.searchParams.get("environment") || DEFAULT_ENVIRONMENT;
      sendJson(response, 200, serializeEnvironment(environment), headOnly);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/routes") {
      await handleRoutesRequest(response, request);
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/cctp-status") {
      await handleCctpStatusRequest(response, request);
      return;
    }

    sendJson(
      response,
      404,
      {
        error: "Not found",
        routes: {
          health: "GET /health",
          app: "GET /",
          config: "GET /api/config",
          routes: "POST /api/routes",
          cctpStatus: "POST /api/cctp-status"
        }
      },
      headOnly
    );
  } catch (error) {
    if (!response.headersSent && !response.writableEnded) {
      sendJson(response, error.statusCode || 500, {
        error: error.message || "Unexpected server error",
        details: error.payload || null
      });
      return;
    }

    console.error("Unhandled request error after response was already sent:", error);
  }
});

server.listen(port, host, () => {
  console.log(`Bridge router listening on http://${host}:${port}`);
});

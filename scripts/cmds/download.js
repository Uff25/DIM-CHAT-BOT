
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const net = require("net");
const dns = require("dns").promises;
const http = require("http");
const https = require("https");

const BRAND = "𝐀𝐑𝐈𝐘𝐀𝐍 𝐒𝐀𝐁𝐁𝐈𝐑";
const LOCKED_AUTHOR = BRAND;
const MAX_SIZE = 200 * 1024 * 1024; // 200 MB

const SUPPORTED = {
  ".mp4": ["video/mp4"],
  ".mp3": ["audio/mpeg", "audio/mp3"],
  ".jpg": ["image/jpeg"],
  ".jpeg": ["image/jpeg"],
  ".png": ["image/png"],
  ".gif": ["image/gif"],
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ],
  ".txt": ["text/plain"],
  ".zip": ["application/zip", "application/x-zip-compressed"]
};

function isPublicIP(ip) {
  const version = net.isIP(ip);

  if (version === 4) {
    const p = ip.split(".").map(Number);

    if (
      p[0] === 0 ||
      p[0] === 10 ||
      p[0] === 127 ||
      p[0] >= 224 ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 192 && p[1] === 0 && p[2] === 0) ||
      (p[0] === 192 && p[1] === 0 && p[2] === 2) ||
      (p[0] === 198 && (p[1] === 18 || p[1] === 19)) ||
      (p[0] === 198 && p[1] === 51 && p[2] === 100) ||
      (p[0] === 203 && p[1] === 0 && p[2] === 113)
    ) {
      return false;
    }

    return true;
  }

  if (version === 6) {
    const normalized = ip.toLowerCase();
    return normalized.startsWith("2") || normalized.startsWith("3");
  }

  return false;
}

async function validateHost(hostname) {
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local")
  ) {
    throw new Error("PRIVATE_HOST");
  }

  const addresses = net.isIP(hostname)
    ? [{ address: hostname }]
    : await dns.lookup(hostname, { all: true, verbatim: true });

  if (
    !addresses.length ||
    addresses.some(item => !isPublicIP(item.address))
  ) {
    throw new Error("PRIVATE_HOST");
  }

  const selected = addresses[0];

  const lookup = (host, options, callback) => {
    if (typeof options === "function") {
      callback = options;
      options = {};
    }

    if (options && options.all) {
      return callback(null, addresses);
    }

    callback(null, selected.address, selected.family);
  };

  return {
    httpAgent: new http.Agent({ lookup, keepAlive: false }),
    httpsAgent: new https.Agent({ lookup, keepAlive: false })
  };
}

module.exports = {
  config: {
    name: "download",
    version: "2.1.0",
    author: LOCKED_AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Download media from direct link",
    category: "media",
    guide: "{pn} <direct-link>"
  },

  onStart: async function ({ api, event, args }) {
    let loadingMsg = null;
    let tempFile = null;

    const send = message =>
      api.sendMessage(message, event.threadID, null, event.messageID);

    const removeLoading = () => {
      if (loadingMsg?.messageID) {
        try {
          api.unsendMessage(loadingMsg.messageID);
        } catch (_) {}
        loadingMsg = null;
      }
    };

    const cleanup = () => {
      if (tempFile && fs.existsSync(tempFile)) {
        try {
          fs.unlinkSync(tempFile);
        } catch (_) {}
      }
      tempFile = null;
    };

    // AUTHOR LOCK SYSTEM
    if (module.exports.config.author !== LOCKED_AUTHOR) {
      return send(
`» 👑 ${BRAND} 👑
───────────────
» ⛔ 𝗙𝗜𝗟𝗘 𝗟𝗢𝗖𝗞𝗘𝗗
» ❌ Author পরিবর্তন করা হয়েছে!
» ⚠️ এই কমান্ডটি বন্ধ করা হলো।
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`
      );
    }

    const input = args[0];

    if (!input) {
      return send(
`» 👑 ${BRAND} 👑
───────────────
» ⚠️ একটি Direct Link দিন।
» 💡 ব্যবহার:
download https://example.com/video.mp4
───────────────
» 📦 সর্বোচ্চ সাইজ: 200 MB
» 🧚‍♀️ ARIYAN CHAT BOT`
      );
    }

    let parsedURL;

    try {
      parsedURL = new URL(input);

      if (
        !["http:", "https:"].includes(parsedURL.protocol) ||
        parsedURL.username ||
        parsedURL.password
      ) {
        throw new Error("INVALID_URL");
      }
    } catch (_) {
      return send(
`» 👑 ${BRAND} 👑
───────────────
» ❌ সঠিক HTTP/HTTPS লিংক দিন।
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`
      );
    }

    let ext;

    try {
      ext = path.extname(
        decodeURIComponent(parsedURL.pathname)
      ).toLowerCase();
    } catch (_) {
      ext = path.extname(parsedURL.pathname).toLowerCase();
    }

    if (!Object.prototype.hasOwnProperty.call(SUPPORTED, ext)) {
      return send(
`» 👑 ${BRAND} 👑
───────────────
» ❌ Unsupported File Type!
» 📁 Supported:
MP4, MP3, JPG, JPEG, PNG,
GIF, PDF, DOCX, TXT, ZIP
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`
      );
    }

    try {
      loadingMsg = await api.sendMessage(
`» 👑 ${BRAND} 👑
───────────────
» ⏳ Downloading...
» 🚀 অনুগ্রহ করে অপেক্ষা করুন।
» 📦 সর্বোচ্চ ফাইল সাইজ: 200 MB
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`,
        event.threadID
      );

      const agents = await validateHost(parsedURL.hostname);

      const response = await axios.get(parsedURL.href, {
        responseType: "arraybuffer",
        timeout: 120000,
        maxContentLength: MAX_SIZE,
        maxBodyLength: MAX_SIZE,
        maxRedirects: 0,
        validateStatus: status => status === 200,
        httpAgent: agents.httpAgent,
        httpsAgent: agents.httpsAgent,
        headers: {
          "User-Agent": "Mozilla/5.0 ARIYAN-CHAT-BOT"
        }
      });

      const buffer = Buffer.from(response.data);

      if (!buffer.length || buffer.length > MAX_SIZE) {
        throw new Error("FILE_SIZE");
      }

      const contentType = (
        response.headers["content-type"] || ""
      ).split(";")[0].trim().toLowerCase();

      const allowedTypes = SUPPORTED[ext];

      if (
        contentType &&
        contentType !== "application/octet-stream" &&
        !allowedTypes.includes(contentType)
      ) {
        throw new Error("INVALID_CONTENT_TYPE");
      }

      const preview = buffer
        .subarray(0, 100)
        .toString("utf8")
        .trim()
        .toLowerCase();

      if (
        preview.startsWith("<!doctype html") ||
        preview.startsWith("<html") ||
        preview.startsWith("<head")
      ) {
        throw new Error("HTML_RESPONSE");
      }

      const fileName =
        `download_${Date.now()}_${crypto.randomBytes(4).toString("hex")}${ext}`;

      tempFile = path.join(__dirname, fileName);

      fs.writeFileSync(tempFile, buffer);

      removeLoading();

      const successText =
`» 👑 ${BRAND} 👑
───────────────
» 🎉 Download Complete!
» 📁 File: ${fileName}
» 📦 Size: ${(buffer.length / (1024 * 1024)).toFixed(2)} MB
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`;

      const attachment = fs.createReadStream(tempFile);

      api.sendMessage(
        {
          body: successText,
          attachment
        },
        event.threadID,
        err => {
          cleanup();

          if (err) {
            console.error("Attachment send error:", err);
          }
        },
        event.messageID
      );

    } catch (err) {
      console.error("Download Error:", err.message || err);

      removeLoading();
      cleanup();

      let reason = "লিংকটি ভুল অথবা সরাসরি ডাউনলোড লিংক নয়।";

      if (err.message === "PRIVATE_HOST") {
        reason = "নিরাপত্তার কারণে এই সার্ভারের লিংক গ্রহণ করা হয়নি।";
      } else if (
        err.message === "FILE_SIZE" ||
        err.code === "ERR_BAD_RESPONSE" ||
        err.message?.includes("maxContentLength")
      ) {
        reason = "ফাইলটি ২০০ MB সীমার চেয়ে বড় অথবা ডাউনলোড করা যায়নি।";
      } else if (err.message === "INVALID_CONTENT_TYPE") {
        reason = "লিংকের ফাইল টাইপ ও আসল ফাইলের ধরন মিলছে না।";
      } else if (err.message === "HTML_RESPONSE") {
        reason = "এটি সরাসরি ফাইল লিংক নয়, একটি ওয়েবপেজ।";
      } else if (err.code === "ECONNABORTED") {
        reason = "ডাউনলোড করতে বেশি সময় লাগছে। পরে আবার চেষ্টা করুন।";
      }

      return api.sendMessage(
`» 👑 ${BRAND} 👑
───────────────
» ❌ Download Failed!
» 💥 ${reason}
───────────────
» 🧚‍♀️ ARIYAN CHAT BOT`,
        event.threadID,
        null,
        event.messageID
      );
    }
  }
};

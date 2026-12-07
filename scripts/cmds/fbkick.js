
module.exports = {
  config: {
    name: "fbkick",
    version: "14.1.0",
    author: "ARIYAN SABBIR",
    countDown: 10,
    role: 2,
    shortDescription: "Group profile review system",
    longDescription: "Find incomplete profiles for admin review.",
    category: "box chat",
    guide: "{pn} | {pn} confirm | {pn} cancel"
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, senderID } = event;
    const botID = String(api.getCurrentUserID());

    if (!global.fbkickPending) {
      global.fbkickPending = new Map();
    }

    // CANCEL REVIEW
    if (args[0] === "cancel") {
      const pending = global.fbkickPending.get(threadID);

      if (!pending || pending.adminID !== String(senderID)) {
        return api.sendMessage(
          "❌ তোমার কোনো Pending Review পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      global.fbkickPending.delete(threadID);

      return api.sendMessage(
`╔━━❖ ✅ REVIEW CANCELLED ❖━━╗
┃
┃ Profile Review বাতিল করা হয়েছে।
┃ কোনো সদস্যকে সরানো হয়নি।
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );
    }

    // CONFIRM REVIEW
    if (args[0] === "confirm") {
      const pending = global.fbkickPending.get(threadID);

      if (!pending) {
        return api.sendMessage(
          "⚠️ কোনো Pending Review পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      if (pending.adminID !== String(senderID)) {
        return api.sendMessage(
          "❌ শুধু Review শুরু করা অ্যাডমিনই নিশ্চিত করতে পারবেন।",
          threadID,
          messageID
        );
      }

      global.fbkickPending.delete(threadID);

      let success = 0;
      let failed = 0;
      const failedNames = [];

      for (const user of pending.users) {
        try {
          const currentInfo = await api.getThreadInfo(threadID);
          const currentAdmins = new Set(
            (currentInfo.adminIDs || []).map(a =>
              String(typeof a === "string" ? a : a.id)
            )
          );

          const stillMember = (currentInfo.userInfo || []).some(
            u => String(u.id) === user.id
          );

          if (!stillMember || currentAdmins.has(user.id) || user.id === botID) {
            continue;
          }

          await api.removeUserFromGroup(user.id, threadID);
          success++;
        } catch (err) {
          failed++;
          failedNames.push(user.name || user.id);
          console.error("FBKICK remove error:", err);
        }

        await new Promise(resolve => setTimeout(resolve, 1200));
      }

      return api.sendMessage(
`╔━━❖ ✅ REVIEW COMPLETE ❖━━╗
┃
┃ 👥 নির্বাচিত সদস্য: ${pending.users.length}
┃ ✅ সফলভাবে সরানো: ${success}
┃ ❌ ব্যর্থ: ${failed}
┃
${failedNames.length
  ? "┃ ⚠️ ব্যর্থ সদস্য:\n" +
    failedNames.slice(0, 10).map(n => `┃ • ${n}`).join("\n") + "\n"
  : ""}╚━━❖ ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );
    }

    // SCAN GROUP
    try {
      const info = await api.getThreadInfo(threadID);

      if (!info || !Array.isArray(info.userInfo)) {
        return api.sendMessage(
          "❌ Group member information পাওয়া যায়নি।",
          threadID,
          messageID
        );
      }

      const adminIDs = new Set(
        (info.adminIDs || []).map(a =>
          String(typeof a === "string" ? a : a.id)
        )
      );

      const candidates = info.userInfo.filter(user => {
        if (!user.id) return false;

        const id = String(user.id);

        if (id === String(senderID) || id === botID) return false;
        if (adminIDs.has(id)) return false;

        const noGender =
          user.gender === undefined ||
          user.gender === null ||
          user.gender === "";

        const noName = !user.name || user.name.trim() === "";

        const noThumb =
          !user.thumbSrc ||
          user.thumbSrc.includes("defaultUser");

        return noGender || noName || noThumb;
      });

      if (candidates.length === 0) {
        return api.sendMessage(
`╔━━❖ 🌸 SCAN COMPLETE ❖━━╗
┃
┃ কোনো অসম্পূর্ণ প্রোফাইল পাওয়া যায়নি।
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
          threadID,
          messageID
        );
      }

      global.fbkickPending.set(threadID, {
        adminID: String(senderID),
        users: candidates.map(user => ({
          id: String(user.id),
          name: user.name || "Unknown"
        }))
      });

      const list = candidates.slice(0, 20).map((user, index) => {
        const reasons = [];

        if (!user.name || !user.name.trim()) reasons.push("Name");

        if (
          !user.thumbSrc ||
          user.thumbSrc.includes("defaultUser")
        ) {
          reasons.push("Profile Picture");
        }

        if (
          user.gender === undefined ||
          user.gender === null ||
          user.gender === ""
        ) {
          reasons.push("Gender");
        }

        return `┃ ${index + 1}. ${user.name || "Unknown"}\n┃ ID: ${user.id}\n┃ Missing: ${reasons.join(", ")}`;
      }).join("\n");

      const extra = candidates.length > 20
        ? `\n┃ ...আরও ${candidates.length - 20} জন`
        : "";

      return api.sendMessage(
`╔━━❖ 🔍 PROFILE REVIEW ❖━━╗
┃
┃ মোট অসম্পূর্ণ প্রোফাইল: ${candidates.length}
┃
${list}${extra}
┃
┣━━━━━━━━━━━━━━━━━━
┃ ⚠️ এগুলো শুধু Review Candidate।
┃ অসম্পূর্ণ প্রোফাইল মানেই Fake ID নয়।
┃
┃ নিশ্চিত করতে:
┃ fbkick confirm
┃
┃ বাতিল করতে:
┃ fbkick cancel
┃
╚━━❖ ARIYAN SABBIR ❖━━╝`,
        threadID,
        messageID
      );

    } catch (error) {
      console.error("FBKICK scan error:", error);

      return api.sendMessage(
        "❌ Scan করতে সমস্যা হয়েছে। Bot API ও Admin Permission পরীক্ষা করো।",
        threadID,
        messageID
      );
    }
  }
};

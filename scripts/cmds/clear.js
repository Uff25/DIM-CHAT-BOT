
module.exports = {
	config: {
		name: "clear",
		aliases: [],
		author: "ARIYAN SABBIR",
		version: "3.0.0",
		countDown: 5,
		role: 0,
		description: {
			en: "Unsend recent messages sent by the bot"
		},
		category: "owner",
		guide: {
			en: "{pn}"
		}
	},

	onStart: async function ({ api, event, message }) {
		const threadID = event.threadID;
		const botID = api.getCurrentUserID();

		try {
			const history = await api.getThreadHistory(threadID, 100);

			if (!Array.isArray(history) || history.length === 0) {
				return message.reply("⚠️ No message history found.");
			}

			const botMessages = history.filter(
				msg => msg.senderID == botID && msg.messageID
			);

			if (!botMessages.length) {
				return message.reply("⚠️ No bot messages found.");
			}

			let success = 0;
			let failed = 0;

			for (const msg of botMessages) {
				try {
					await api.unsendMessage(msg.messageID);
					success++;
				}
				catch (err) {
					failed++;
				}
			}

			return message.reply(
				"╭━━━〔 𝐀𝐑𝐈𝐘𝐀𝐍 𝐒𝐀𝐁𝐁𝐈𝐑 〕━━━╮\n" +
				"┃ 🧹 MESSAGE CLEANER\n" +
				"┣━━━━━━━━━━━━━━━━━━\n" +
				`┃ ✅ Unsent: ${success}\n` +
				`┃ ❌ Failed: ${failed}\n` +
				"┣━━━━━━━━━━━━━━━━━━\n" +
				"┃ 🛡️ POWERED BY ARIYAN SABBIR\n" +
				"╰━━━━━━━━━━━━━━━━━━╯"
			);
		}
		catch (error) {
			console.error("[CLEAR ERROR]", error);
			return message.reply(
				"❌ Failed to retrieve message history. Please check bot permissions or API support."
			);
		}
	}
};

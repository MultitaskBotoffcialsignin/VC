require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} = require("discord.js");

const http = require("http");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates
    ]
});

const commands = [
    new SlashCommandBuilder()
        .setName("movevc")
        .setDescription("Move a member into a selected voice channel")
        .addUserOption(option =>
            option.setName("member")
                .setDescription("Member to move")
                .setRequired(true))
        .addChannelOption(option =>
            option.setName("channel")
                .setDescription("Voice channel to move them into")
                .addChannelTypes(2)
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

    new SlashCommandBuilder()
        .setName("removevc")
        .setDescription("Disconnect a member from their voice channel")
        .addUserOption(option =>
            option.setName("member")
                .setDescription("Member to disconnect")
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),

    new SlashCommandBuilder()
        .setName("seevc")
        .setDescription("See the members currently in a voice channel")
        .addChannelOption(option =>
            option.setName("channel")
                .setDescription("Voice channel to check")
                .addChannelTypes(2)
                .setRequired(true))
].map(command => command.toJSON());

async function registerCommands() {
    const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
    const route = process.env.GUILD_ID
        ? Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID)
        : Routes.applicationCommands(process.env.CLIENT_ID);

    await rest.put(route, { body: commands });
    console.log("VC slash commands registered.");
}

client.once("ready", async () => {
    console.log(`VC bot online as ${client.user.tag}`);
    try {
        await registerCommands();
    } catch (error) {
        console.error("Slash command registration failed:", error);
    }
});

client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.MoveMembers)) {
        return interaction.reply({
            content: "You need the **Move Members** permission to use VC commands.",
            ephemeral: true
        });
    }

    try {
        if (interaction.commandName === "movevc") {
            const member = interaction.options.getMember("member");
            const channel = interaction.options.getChannel("channel");

            if (!member) {
                return interaction.reply({ content: "I couldn't find that server member.", ephemeral: true });
            }
            if (!member.voice.channel) {
                return interaction.reply({ content: `${member.user.tag} is not currently in a voice channel.`, ephemeral: true });
            }
            if (!member.voice.channelId) {
                return interaction.reply({ content: "That member isn't connected to voice.", ephemeral: true });
            }

            await member.voice.setChannel(channel, `Moved by ${interaction.user.tag} using /movevc`);
            return interaction.reply({
                content: `Moved ${member.user} to ${channel}.`,
                allowedMentions: { users: [member.id] }
            });
        }

        if (interaction.commandName === "removevc") {
            const member = interaction.options.getMember("member");

            if (!member) {
                return interaction.reply({ content: "I couldn't find that server member.", ephemeral: true });
            }
            if (!member.voice.channel) {
                return interaction.reply({ content: `${member.user.tag} is not in a voice channel.`, ephemeral: true });
            }

            await member.voice.disconnect(`Disconnected by ${interaction.user.tag} using /removevc`);
            return interaction.reply({ content: `Removed ${member.user} from voice chat.` });
        }

        if (interaction.commandName === "seevc") {
            const channel = interaction.options.getChannel("channel");
            const members = [...channel.members.values()];

            const embed = new EmbedBuilder()
                .setColor(0x2471E8)
                .setTitle(`Members in ${channel.name}`)
                .setDescription(members.length
                    ? members.map(member => `• ${member.user.tag}`).join("\n")
                    : "Nobody is currently in this voice channel.")
                .setFooter({ text: "VC • Voice Channel Manager" })
                .setTimestamp();

            return interaction.reply({ embeds: [embed] });
        }
    } catch (error) {
        console.error("Command error:", error);
        const reply = {
            content: "Something went wrong. Check that I have **Move Members** permission and can access that voice channel.",
            ephemeral: true
        };

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp(reply).catch(() => {});
        } else {
            await interaction.reply(reply).catch(() => {});
        }
    }
});

if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) {
    console.error("Missing DISCORD_TOKEN or CLIENT_ID in your .env file.");
    process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {
    if (req.url === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ service: "VC Discord Bot", status: client.isReady() ? "online" : "starting" }));
    }

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>VC Discord Bot</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#f4f7ff;font-family:Arial,sans-serif;padding:24px}
main{width:min(560px,100%);background:#151d32;border:1px solid #293858;border-radius:20px;padding:32px;text-align:center;box-shadow:0 18px 60px #0006}
.logo{font-size:48px}h1{margin:12px 0;color:#70a7ff}p{color:#c5d2e8;line-height:1.6}.status{display:inline-block;margin:14px 0;padding:10px 16px;border-radius:999px;background:#123b2a;color:#82f3b2;font-weight:bold}
.commands{margin-top:20px;text-align:left;background:#0e1526;padding:16px;border-radius:12px}.commands code{color:#8ab4ff}footer{margin-top:22px;color:#8090aa;font-size:12px}
</style>
</head>
<body><main><div class="logo">🎙️</div><h1>VC Discord Bot</h1><div class="status">● Service is running</div>
<p>A voice channel management bot for Discord. Use the slash commands inside your server to manage voice channels.</p>
<div class="commands"><strong>Available commands</strong><p><code>/movevc</code> — Move a member to a voice channel<br><code>/removevc</code> — Disconnect a member from voice<br><code>/seevc</code> — List who is in a voice channel</p></div>
<footer>VC Bot • Status endpoint: /health</footer></main></body></html>`);
});

server.listen(PORT, "0.0.0.0", () => console.log(`VC website listening on port ${PORT}`));

client.login(process.env.DISCORD_TOKEN);

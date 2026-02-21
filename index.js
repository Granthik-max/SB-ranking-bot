require('dotenv').config();
const {
    Client,
    GatewayIntentBits,
    REST,
    Routes,
    SlashCommandBuilder
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers
    ]
});

// ===== SLASH COMMAND SETUP =====

const commands = [
    new SlashCommandBuilder()
        .setName('rank')
        .setDescription('Give a rank role to a user')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Select the user')
                .setRequired(true))
        .addRoleOption(option =>
            option.setName('role')
                .setDescription('Select the rank role')
                .setRequired(true))
        .toJSON()
];

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('Registering slash command...');
        await rest.put(
            Routes.applicationGuildCommands(
                process.env.CLIENT_ID,
                process.env.GUILD_ID
            ),
            { body: commands }
        );
        console.log('Slash command registered.');
    } catch (error) {
        console.error(error);
    }
})();

// ===== BOT READY =====

client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// ===== COMMAND HANDLER =====

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === 'rank') {

        // 🔒 Restrict to Admin Role
        if (!interaction.member.roles.cache.has(process.env.ADMIN_ROLE_ID)) {
            return interaction.reply({
                content: '❌ You are not allowed to use this command.',
                ephemeral: true
            });
        }

        const member = interaction.options.getMember('user');
        const role = interaction.options.getRole('role');

        if (!member || !role) {
            return interaction.reply({
                content: '❌ Invalid user or role.',
                ephemeral: true
            });
        }

        try {

            // 🔥 Auto remove all existing Stage roles
            const stageRoles = interaction.guild.roles.cache.filter(r =>
                r.name.toLowerCase().includes('stage')
            );

            const rolesToRemove = member.roles.cache.filter(r =>
                stageRoles.has(r.id)
            );

            await member.roles.remove(rolesToRemove);

            // Add new rank
            await member.roles.add(role);

            await interaction.reply({
                content: `🎖️ ${member} has been ranked to **${role.name}**`
            });

        } catch (error) {
            console.error(error);
            await interaction.reply({
                content: '❌ Error assigning role. Check bot role position.',
                ephemeral: true
            });
        }
    }
});

client.login(process.env.TOKEN);
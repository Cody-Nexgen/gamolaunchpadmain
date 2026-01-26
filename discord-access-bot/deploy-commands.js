import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import dotenv from 'dotenv';
dotenv.config();

const commands = [
    new SlashCommandBuilder()
        .setName('code')
        .setDescription('Generate an access code for the website'),
    new SlashCommandBuilder()
        .setName('help')
        .setDescription('Get help with Gamo Access'),
    new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Admin operations')
        .addSubcommand(subcommand =>
            subcommand
                .setName('approve')
                .setDescription('Approve a user for access')
                .addUserOption(option => 
                    option.setName('user')
                        .setDescription('The user to approve')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List all active access codes'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setDescription('Delete an access code')
                .addStringOption(option =>
                    option.setName('code')
                        .setDescription('The access code to delete')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for deletion')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('blacklist')
                .setDescription('Revoke approval and codes from a user')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The user to blacklist')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for blacklisting')
                        .setRequired(false)))
        .setDefaultMemberPermissions(0) // Admin only (though we will check ID in code too)
];

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Started refreshing application (/) commands.');

        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );

        console.log('Successfully reloaded application (/) commands.');
    } catch (error) {
        console.error(error);
    }
})();

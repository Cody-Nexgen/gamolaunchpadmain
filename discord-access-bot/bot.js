import { Client, GatewayIntentBits, ButtonBuilder, ActionRowBuilder, ButtonStyle, ComponentType, ActivityType } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config();

const ADMIN_ID = '1091163385799917609';

// Initialize Supabase
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Initialize Discord Client
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildMembers, // REQUIRED for fetching members
        GatewayIntentBits.MessageContent
    ]
});

client.once('ready', () => { // "ready" is deprecated in v14+, using "ready" is fine but "ClientReady" is preferred, but the warning said "The ready event has been renamed to clientReady". Wait, actually passing string 'ready' is usually fine, but let's stick to standard.
// Actually, let's keep 'ready' but the user log said: "The ready event has been renamed to clientReady...".
// I'll leave 'ready' string as is or switch to Events.ClientReady if I import Events.
// To keep it simple and fix the Intent which is the main issue:
    console.log(`Logged in as ${client.user.tag}!`);
    client.user.setActivity('over launchpad access', { type: ActivityType.Watching });
});

async function resolveUser(username) {
    for (const guild of client.guilds.cache.values()) {
        try {
            // 1. Check cache first (cheap)
            let member = guild.members.cache.find(m => m.user.username === username);
            if (member) return member.user;

            // 2. API Search (targeted)
            // Query searches username/nickname. Limit to 1 to reduce load.
            const members = await guild.members.fetch({ query: username, limit: 1 });
            // API search is fuzzy, so ensure exact match
            member = members.find(m => m.user.username === username);
            if (member) return member.user;
        } catch (e) {
            console.error(`Failed to fetch member ${username} in guild ${guild.id}`, e);
        }
    }
    return null;
}

client.on('interactionCreate', async interaction => {
    try {
        if (interaction.isChatInputCommand()) {
            const { commandName } = interaction;

            if (commandName === 'help') {
                const row = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setLabel('Support')
                            .setStyle(ButtonStyle.Link)
                            .setURL(`https://discord.com/users/${ADMIN_ID}`)
                    );
                
                return interaction.reply({
                    content: `Please DM <@${ADMIN_ID}> for support.`,
                    components: [row],
                    ephemeral: true
                });
            }

            if (commandName === 'code') {
                if (interaction.guildId) {
                    return interaction.reply({ 
                        content: 'Please DM me to use this command.', 
                        ephemeral: true 
                    });
                }

                const row = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('generate_code')
                            .setLabel('Generate Code')
                            .setStyle(ButtonStyle.Primary),
                    );

                await interaction.reply({
                    content: 'Generate an access code?',
                    components: [row],
                    ephemeral: true
                });
            }

            if (commandName === 'admin') {
                if (interaction.user.id !== ADMIN_ID) {
                    return interaction.reply({ content: 'You are not authorized to use this command.', ephemeral: true });
                }

                const subcommand = interaction.options.getSubcommand();

                if (subcommand === 'approve') {
                    await interaction.deferReply({ ephemeral: true });
                    const user = interaction.options.getUser('user');

                    // Removed user null check as getUser returns the user object directly from the interaction/cache layer or partial if resolved.
                    // Actually, if required=true, it should always be there.
                    if (!user) {
                         return interaction.editReply('User not found.');
                    }

                    const { error } = await supabase
                        .from('users')
                        .upsert({ discord_id: user.id, approved: true }, { onConflict: 'discord_id' });

                    if (error) {
                        console.error(error);
                        return interaction.editReply('Database error approving user.');
                    }

                    // Notify User
                    try {
                        const row = new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setLabel('Get started')
                                    .setStyle(ButtonStyle.Link)
                                    .setURL(`https://discord.com/users/${client.user.id}`) // Link to DM bot
                            );
                        
                        await user.send({
                            content: 'You have been approved for Gamo Launchpad access! Run `/code` in my DMs to get started.',
                            components: [row]
                        });
                        interaction.editReply(`Successfully approved **${user.tag}** (${user.id}). Notification sent.`);
                    } catch (e) {
                        interaction.editReply(`Successfully approved **${user.tag}** (${user.id}), but failed to DM them.`);
                    }
                }

                if (subcommand === 'list') {
                    await interaction.deferReply({ ephemeral: true });
                    const { data: codes, error } = await supabase
                        .from('access_codes')
                        .select('code_hash, discord_id'); // code_hash is actually plaintext now

                    if (error) {
                        return interaction.editReply('Error fetching codes.');
                    }

                    if (!codes || codes.length === 0) {
                        return interaction.editReply('No active codes found.');
                    }

                    const list = codes.map(c => `\`${c.code_hash}\` - <@${c.discord_id}> (${c.discord_id})`).join('\n');
                    // Split if too long (simple check)
                    if (list.length > 1900) {
                         return interaction.editReply({ content: 'Active Codes (Truncated):\n' + list.substring(0, 1900), allowedMentions: { users: [] } });
                    }
                    interaction.editReply({ content: 'Active Codes:\n' + list, allowedMentions: { users: [] } });
                }

                if (subcommand === 'delete') {
                    await interaction.deferReply({ ephemeral: true });
                    const codeToDelete = interaction.options.getString('code');
                    const reason = interaction.options.getString('reason') || 'No reason provided';

                    // Find who owns the code
                    const { data: codeData } = await supabase
                        .from('access_codes')
                        .select('discord_id')
                        .eq('code_hash', codeToDelete) // Plaintext match
                        .single();

                    if (!codeData) {
                        return interaction.editReply('Code not found.');
                    }

                    const { error } = await supabase
                        .from('access_codes')
                        .delete()
                        .eq('code_hash', codeToDelete);

                    if (error) {
                        return interaction.editReply('Error deleting code.');
                    }

                    // Notify User
                    try {
                        const user = await client.users.fetch(codeData.discord_id);
                        if (user) {
                            const helpRow = new ActionRowBuilder()
                                .addComponents(
                                    new ButtonBuilder()
                                        .setCustomId('help_button')
                                        .setLabel('Help')
                                        .setStyle(ButtonStyle.Secondary)
                                );

                            await user.send({
                                content: `Oh no! Your gamo code has been removed.\nReason: ${reason}`,
                                components: [helpRow]
                            });
                        }
                        interaction.editReply(`Deleted code \`${codeToDelete}\` and notified user.`);
                    } catch (e) {
                         interaction.editReply(`Deleted code \`${codeToDelete}\`, but failed to notify user (might have blocked bot).`);
                    }
                }

                if (subcommand === 'blacklist') {
                    await interaction.deferReply({ ephemeral: true });
                    const user = interaction.options.getUser('user');
                    const reason = interaction.options.getString('reason') || 'No reason provided';

                    if (!user) {
                        return interaction.editReply('User not found.');
                    }

                    // 1. Revoke Approval (set approved = false)
                    // Note: If you want a dedicated "blacklisted" state, we might need a status column, 
                    // but "approved: false" stops them from generating codes which is enough for now.
                    // Upsert makes sure row exists if not already.
                    const { error: userError } = await supabase
                        .from('users')
                        .upsert({ discord_id: user.id, approved: false }, { onConflict: 'discord_id' });

                    if (userError) {
                        console.error(userError);
                        return interaction.editReply('Database error updating user status.');
                    }

                    // 2. Delete Active Codes
                    const { error: codeError } = await supabase
                        .from('access_codes')
                        .delete()
                        .eq('discord_id', user.id);

                    if (codeError) {
                        console.error(codeError);
                        // Continue to notify
                    }

                    // 3. Notify User
                    try {
                         const helpRow = new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId('help_button')
                                    .setLabel('Help')
                                    .setStyle(ButtonStyle.Secondary)
                            );

                        await user.send({
                            content: `Your access to Gamo Launchpad has been revoked.\nReason: ${reason}`,
                            components: [helpRow]
                        });
                        interaction.editReply(`Successfully blacklisted **${user.tag}** and removed their codes.`);
                    } catch (e) {
                        interaction.editReply(`Successfully blacklisted **${user.tag}** and removed codes, but failed to DM them.`);
                    }
                }
            }
        } 
        else if (interaction.isButton()) {
            if (interaction.customId === 'help_button') {
                await interaction.reply({
                     content: `Please DM <@${ADMIN_ID}> for support.`,
                     ephemeral: true
                });
            }

            if (interaction.customId === 'generate_code') {
                await interaction.deferReply({ ephemeral: true });

                const discordId = interaction.user.id;

                // 1. Check approval
                const { data: user, error: userError } = await supabase
                    .from('users')
                    .select('approved')
                    .eq('discord_id', discordId)
                    .single();

                if (userError || !user || !user.approved) {
                    return interaction.editReply('You are not approved yet.');
                }

                // 2. Check for existing code
                // PERMANENT CODE: Check if they already have one.
                const { data: existingCodes } = await supabase
                    .from('access_codes')
                    .select('code_hash') // plaintext
                    .eq('discord_id', discordId);
                    
                if (existingCodes && existingCodes.length > 0) {
                    // Return existing code
                    const existingCode = existingCodes[0].code_hash;
                    return interaction.editReply({
                         content: `You already have an active access code: \`${existingCode}\`\nThis code does not expire.`
                    });
                }

                // 3. Generate Code
                // Generate a random 16-char code
                const code = crypto.randomBytes(8).toString('hex').toUpperCase(); // 16 chars
                // Format nicely: XXXX-XXXX-XXXX-XXXX
                const formattedCode = code.match(/.{1,4}/g).join('-');
                
                // Store PLAINTEXT as requested
                const { error: insertError } = await supabase
                    .from('access_codes')
                    .insert({
                        discord_id: discordId,
                        code_hash: formattedCode, // Storing plaintext
                        expires_at: new Date(Date.now() + 100 * 365 * 24 * 60 * 60 * 1000).toISOString(), // "Permanent" (100 years), or just ignore column
                        used: false
                    });

                if (insertError) {
                    console.error('DB Insert Error:', insertError);
                    return interaction.editReply('Failed to generate code. Please try again later.');
                }

                // 4. Send Code
                const row = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('generate_code')
                            .setLabel('Generate Code')
                            .setStyle(ButtonStyle.Primary)
                            .setDisabled(true),
                    );
                
                try {
                     await interaction.message.edit({ components: [row] });
                } catch (e) { /* ignore */ }

                await interaction.editReply({
                    content: `Your access code: \`${formattedCode}\`\nThis code is permanent.\nEnter it at: https://gamo-launchpad.vercel.app/access`
                });
            }
        }
    } catch (error) {
        console.error('Interaction Error:', error);
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ content: 'An error occurred.', ephemeral: true });
        }
    }
});

client.login(process.env.DISCORD_TOKEN);

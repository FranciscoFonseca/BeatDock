const { SlashCommandBuilder } = require('discord.js');
const { requirePlayer } = require('../utils/interactionHelpers');
const { validatePlaybackQuery } = require('../utils/queryGuard');
const { schedulePlayerUpdate } = require('../utils/playerLifecycle');
const { startRadio } = require('../utils/radio');
const logger = require('../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('radio')
        .setDescription('Start a YouTube radio (mix) from the current song or another one.')
        .addStringOption((option) =>
            option.setName('song')
                .setDescription('Song name or YouTube link (default: the current song)')
                .setRequired(false)
                .setMaxLength(200)),
    async execute(interaction) {
        const { client } = interaction;

        const player = await requirePlayer(interaction);
        if (!player) return;

        logger.cmd(`/radio by ${interaction.user.tag} in #${interaction.channel.name} (Guild: ${interaction.guild.name})`);
        await interaction.deferReply();

        let seed = player.queue.current;
        const raw = interaction.options.getString('song');
        if (raw) {
            const query = raw.trim();
            const safety = await validatePlaybackQuery(query);
            if (!safety.allowed) return interaction.editReply(client.t('QUERY_NOT_ALLOWED'));
            const res = await player.search({ query }, interaction.user).catch(() => null);
            seed = res?.tracks?.[0];
            if (!seed) return interaction.editReply(client.t('NO_RESULTS'));
        }
        if (!seed) return interaction.editReply(client.t('NOTHING_PLAYING'));

        const { added } = await startRadio(client, player, seed);
        if (!added) return interaction.editReply(client.t('RADIO_UNAVAILABLE'));

        schedulePlayerUpdate(client, interaction.guild.id, 100);
        return interaction.editReply(client.t('RADIO_STARTED', seed.info?.title || client.t('UNKNOWN_TITLE'), added));
    },
};

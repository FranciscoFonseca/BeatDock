const { findRadioTracks } = require('./autoplay');

/**
 * Queues YouTube's radio (RD mix) for a song and turns autoplay on, so the radio keeps
 * going with more of the same once the mix runs out - like "Start radio" on YouTube.
 * The queue is appended to, never replaced: in a shared voice channel other people's
 * songs stay. Returns how many tracks were added (0 when YouTube has no mix for it).
 */
async function startRadio(client, player, seedTrack) {
    const tracks = await findRadioTracks(player, seedTrack);
    if (!tracks.length) return { added: 0 };

    for (const track of tracks) {
        if (track !== seedTrack) track.userData = { ...(track.userData || {}), autoplay: true };
    }

    // Autoplay and loop are exclusive (see /autoplay).
    client.autoplayEnabled.set(player.guildId, true);
    if (player.repeatMode && player.repeatMode !== 'off') player.setRepeatMode('off');

    await player.queue.add(tracks);
    if (!player.playing && !player.paused) await player.play();
    return { added: tracks.length };
}

module.exports = { startRadio };

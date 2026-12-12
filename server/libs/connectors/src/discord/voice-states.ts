/**
 * Which voice channel each member is in, per server. Discord's VOICE_STATE_UPDATE only
 * gives the new channel: telling "left A" from "joined B" needs the previous one. Filled
 * from the `voice_states` of GUILD_CREATE, which the Gateway sends for every server on
 * each new session.
 */
export class VoiceStates {
  private readonly guilds = new Map<string, Map<string, string>>();

  /** Replaces what is known of the server with its current voice states. */
  seed(
    guildId: string,
    states: readonly { user_id: string; channel_id: string | null }[],
  ): void {
    const members = new Map<string, string>();
    for (const state of states) {
      if (state.channel_id) members.set(state.user_id, state.channel_id);
    }
    this.guilds.set(guildId, members);
  }

  /** The bot left the server, or it became unavailable. */
  forget(guildId: string): void {
    this.guilds.delete(guildId);
  }

  /** Records where the member is now; returns where they were, or `null`. */
  move(
    guildId: string,
    userId: string,
    channelId: string | null,
  ): string | null {
    let members = this.guilds.get(guildId);
    if (!members) {
      members = new Map();
      this.guilds.set(guildId, members);
    }
    const previous = members.get(userId) ?? null;
    if (channelId) members.set(userId, channelId);
    else members.delete(userId);
    return previous;
  }
}

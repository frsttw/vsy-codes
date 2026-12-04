class IntegrationGateway {
  constructor({ textClient, musicClient }) {
    if (typeof textClient?.complete !== 'function') {
      throw new Error('The text client must expose complete.');
    }
    if (typeof musicClient?.search !== 'function') {
      throw new Error('The music client must expose search.');
    }

    this.textClient = textClient;
    this.musicClient = musicClient;
  }

  async processText(input) {
    const content = String(input ?? '').trim();
    if (!content) throw new Error('The text is required.');
    return this.textClient.complete({ content });
  }

  async searchTrack(query) {
    const search = String(query ?? '').trim();
    if (!search) throw new Error('The search query is required.');

    const tracks = await this.musicClient.search(search);
    if (!Array.isArray(tracks)) throw new Error('The search returned an invalid format.');
    return tracks.map(({ title, author, duration }) => ({ title, author, duration }));
  }
}

module.exports = { IntegrationGateway };

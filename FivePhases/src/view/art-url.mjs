// Both the source and the release modules live two levels below the game root.
export const artUrl = file => new URL('../../assets/art/' + file, import.meta.url).href;

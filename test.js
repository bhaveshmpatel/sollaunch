const { getMintLen, ExtensionType } = require("@solana/spl-token");
console.log(getMintLen([ExtensionType.MetadataPointer]));

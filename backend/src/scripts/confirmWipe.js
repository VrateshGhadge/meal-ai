// The seed and clean scripts delete real data from whatever database MONGO_URL
// points to, so they only run when --wipe is passed.
module.exports = function confirmWipe(what) {
    if (process.argv.includes('--wipe')) return;

    const [, target = 'the configured database'] =
        (process.env.MONGO_URL || '').match(/^mongodb(?:\+srv)?:\/\/(?:[^@]*@)?([^?]+)/) || [];
    console.error(`This deletes ${what} in ${target}. Run it again with --wipe if that is what you want.`);
    process.exit(1);
};

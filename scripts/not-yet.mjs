// Stub for commands scheduled for later steps of docs/build-spec.md section 13.
const [command = 'this command', step = '?'] = process.argv.slice(2);
console.error(`${command} is not implemented yet (build plan step ${step}).`);
process.exit(1);

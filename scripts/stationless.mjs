// Prints the public projects that have no place on the path yet, one to a line.
import { stationless } from '../src/stations.mjs';

const response = await fetch('https://api.github.com/orgs/walktalkmeditate/repos?type=public&per_page=100', { headers: process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}, signal: AbortSignal.timeout(20_000) });
if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
for (const name of stationless(await response.json())) console.log(name);

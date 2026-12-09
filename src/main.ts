import "./style.css";
import { SPECIES_DEFINITIONS } from "./data/speciesRegistry";

// Full engine lands in a follow-up commit; this placeholder just proves the
// build/deploy pipeline works end to end and that the ported data loads.
const app = document.querySelector<HTMLDivElement>("#app")!;
const canvas = document.createElement("canvas");
canvas.width = 480;
canvas.height = 320;
app.appendChild(canvas);

const ctx = canvas.getContext("2d")!;
ctx.fillStyle = "#1a1f2b";
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = "#f2d675";
ctx.font = "bold 28px sans-serif";
ctx.textAlign = "center";
ctx.fillText("Eidolon Hunters", canvas.width / 2, 140);
ctx.font = "16px sans-serif";
ctx.fillStyle = "#cfd3e6";
ctx.fillText(`${SPECIES_DEFINITIONS.length} Eidolon loaded`, canvas.width / 2, 175);
ctx.fillText("Overworld coming next", canvas.width / 2, 200);

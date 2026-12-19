// Produce a double-clickable HTML copy without a package manager or external CDN.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, extname, dirname } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = file => readFileSync(resolve(root, file), "utf8");
const mime = {
  ".svg":"image/svg+xml", ".ttf":"font/ttf", ".png":"image/png",
  ".txt":"text/plain", ".json":"application/json"
};
const data = (type, buffer) => "data:" + type + ";base64," + buffer.toString("base64");
const embed = file => data(mime[extname(file)], readFileSync(resolve(root,file)));
function bundle(file) {
  return read(file).replace(/from "(\.\/[^"]+?\.js)(?:\?[^"]*)?"/g, (_, path) => {
    const source = bundle(resolve(root,dirname(file),path));
    return 'from "' + data("text/javascript", Buffer.from(source)) + '"';
  });
}

const css = read("styles.css").replace(/url\("?(\.\/assets\/[^")]+)"?\)/g, (_,path) => "url(" + embed(path) + ")");
const icons = read("assets/icons.svg").replace("<svg ", '<svg style="position:absolute;width:0;height:0" aria-hidden="true" ');
const js = bundle("novelai.js")
  .replaceAll("./assets/icons.svg#", "#")
  .replace(/\.\/(?:assets\/img\/[^"]+\.png|defaults\/[^"]+\.(?:txt|json))/g, embed)
  .replace(/<\/script/gi,"<\\/script");
const licenses = ["LICENSE","vendor/fflate.LICENSE","assets/fonts/UnifrakturMaguntia-OFL.txt"]
  .map(file=>read(file).replaceAll("--","–")).join("\n");
const html = read("index.html")
  .replaceAll("./assets/icons.svg#", "#")
  .replaceAll("./assets/mark.svg", embed("assets/mark.svg"))
  .replace(/<link rel="stylesheet".+?>/, () => "<style>\n" + css + "</style>")
  .replace(/<body\b[^>]*>/, tag => tag + icons)
  .replace(/<script type="module" src="\.\/novelai.js[^"]*"><\/script>/,
    () => '<!--\n' + licenses + '\n-->\n<script type="module">\n' + js + '\n</script>');
const output = resolve(root, "dist/NovelAI-Image-Studio.html");
mkdirSync(dirname(output), { recursive:true });
writeFileSync(output, html);
console.log(output);

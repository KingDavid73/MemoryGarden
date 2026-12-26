const fs = require("node:fs");
const read = name => fs.readFileSync("public/" + name, "utf8");
const image = path => "data:image/png;base64," + fs.readFileSync("public/" + path).toString("base64");
// Large data URLs exceed browser limits for CSS custom properties.
const css = read("styles.css").replace(/url\("(.+?)"\)/g, (_, path) => 'url("' + image(path) + '")');
const html = read("index.html")
  .replace(/<link rel="(?:manifest|apple-touch-icon|icon)".*?>/g, "")
  .replace(/<link rel="stylesheet".*?>/, () => "<style>" + css + "</style>")
  .replace(/src="(.+?\.png)"/g, (_, path) => 'src="' + image(path) + '"')
  .replace(/<script src="\.\/(\w+\.js).*?><\/script>/g, (_, name) => "<script>" + read(name) + "</script>")
  .replace('href="./"', 'href="#garden-name"')
  .replace("<head>", '<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'">');
fs.mkdirSync("builds", { recursive: true });
fs.writeFileSync("builds/MemoryGarden.html", html);

const fs = require("fs");
const path = require("path");

const srcDir = path.join(__dirname, "src");
const pkg = require("./package.json");
const declaredDeps = {
  ...pkg.dependencies,
  ...pkg.devDependencies,
};

function walk(dir, filelist = []) {
  const files = fs.readdirSync(dir);
  files.forEach((file) => {
    const filepath = path.join(dir, file);
    if (fs.statSync(filepath).isDirectory()) {
      filelist = walk(filepath, filelist);
    } else if (file.endsWith(".js") || file.endsWith(".jsx") || file.endsWith(".ts") || file.endsWith(".tsx")) {
      filelist.push(filepath);
    }
  });
  return filelist;
}

function extractImports(file) {
  const content = fs.readFileSync(file, "utf8");
  const regex = /(?:import|require)\s+(?:.*from\s+)?['"]([^'"]+)['"]/g;
  const imports = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    const dep = match[1].split("/")[0]; // take root package name
    if (!dep.startsWith(".")) imports.push(dep);
  }
  return imports;
}

// Main
const allFiles = walk(srcDir);
const allImports = new Set();
allFiles.forEach((file) => {
  extractImports(file).forEach((imp) => allImports.add(imp));
});

const missing = [...allImports].filter((imp) => !declaredDeps[imp]);

if (missing.length) {
  console.log("❌ Missing dependencies:");
  missing.forEach((dep) => console.log(" - " + dep));
  console.log("\n👉 Install them with:");
  console.log("npm install " + missing.join(" "));
} else {
  console.log("✅ All dependencies are properly declared in package.json");
}

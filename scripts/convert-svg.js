import sharp from 'sharp'
import fs from 'fs'

async function convertSvgToPng(svgPath, outputPath) {
  try {
    const svgBuffer = fs.readFileSync(svgPath);
    
    await sharp(svgBuffer)
      .resize(svgBuffer.width, svgBuffer.height)
      .png()
      .toFile(outputPath);
    
    console.log(`✓ Converted ${svgPath} to ${outputPath}`);
  } catch (error) {
    console.error('Error converting SVG:', error);
  }
}

convertSvgToPng('./public/favicon.svg', './public/favicon.ico');

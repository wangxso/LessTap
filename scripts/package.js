import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { platform } from 'os';

async function packageExtension() {
  // Check if dist directory exists
  if (!existsSync('dist')) {
    console.error('Error: dist directory not found. Run "npm run build" first.');
    process.exit(1);
  }

  const outputFile = 'bookmark-tab-manager.zip';
  
  try {
    // Remove existing zip if it exists
    if (existsSync(outputFile)) {
      if (platform() === 'win32') {
        execSync(`del ${outputFile}`, { stdio: 'inherit' });
      } else {
        execSync(`rm ${outputFile}`, { stdio: 'inherit' });
      }
    }

    // Create zip file based on platform
    if (platform() === 'win32') {
      // Windows: Use PowerShell's Compress-Archive
      execSync(
        `powershell -Command "Compress-Archive -Path dist\\* -DestinationPath ${outputFile} -Force"`,
        { stdio: 'inherit' }
      );
    } else {
      // Unix-like systems: Use zip command
      execSync(`cd dist && zip -r ../${outputFile} . && cd ..`, { stdio: 'inherit' });
    }

    console.log('\n✓ Extension packaged successfully!');
    console.log(`  File: ${outputFile}`);
    console.log('\nTo load the extension in Chrome:');
    console.log('  1. Open chrome://extensions/');
    console.log('  2. Enable "Developer mode"');
    console.log('  3. Click "Load unpacked"');
    console.log('  4. Select the "dist" folder');
  } catch (error) {
    console.error('Error packaging extension:', error.message);
    process.exit(1);
  }
}

packageExtension().catch(console.error);

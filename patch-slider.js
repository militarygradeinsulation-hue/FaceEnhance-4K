import fs from 'fs';
let content = fs.readFileSync('components/ComparisonSlider.tsx', 'utf8');
content = content.replace(
  'const [sliderPosition, setSliderPosition] = useState(50);',
  'const [sliderPosition, setSliderPosition] = useState(50);\n  console.log("ComparisonSlider render: afterImage length=", afterImage ? afterImage.length : "null");'
);
fs.writeFileSync('components/ComparisonSlider.tsx', content);

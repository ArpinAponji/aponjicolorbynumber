/**
 * Programmatic sample template generators for Aponji Color by Number
 * Using canvas drawing paths to generate clean pixel shapes at any grid size
 */

export interface SampleTemplate {
  id: string;
  nameBn: string;
  nameEn: string;
  draw: (ctx: CanvasRenderingContext2D, size: number) => void;
}

export const SAMPLE_TEMPLATES: SampleTemplate[] = [
  {
    id: 'heart',
    nameBn: 'লাল হৃদয়',
    nameEn: 'Crimson Heart',
    draw: (ctx: CanvasRenderingContext2D, size: number) => {
      // Background
      ctx.fillStyle = '#FFF5F5';
      ctx.fillRect(0, 0, size, size);

      // Draw a scale-independent heart
      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.scale(size / 40, size / 40); // Base canvas size 40x40

      ctx.fillStyle = '#E53E3E'; // Red heart
      ctx.beginPath();
      ctx.moveTo(0, 8);
      // Left side curve
      ctx.bezierCurveTo(-15, -10, -25, 10, 0, 30);
      // Right side curve
      ctx.bezierCurveTo(25, 10, 15, -10, 0, 8);
      ctx.fill();

      // Small cute heart highlight
      ctx.fillStyle = '#FEB2B2';
      ctx.beginPath();
      // Highlight on top-left of the heart
      ctx.arc(-8, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  },
  {
    id: 'flower',
    nameBn: 'বসন্তের ফুল',
    nameEn: 'Spring Flower',
    draw: (ctx: CanvasRenderingContext2D, size: number) => {
      // Sky/background
      ctx.fillStyle = '#EDFDFD';
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(size / 2, size / 2);
      ctx.scale(size / 100, size / 100); // Scale relative to 100x100

      // Stem (গাছের কাণ্ড)
      ctx.strokeStyle = '#38A169';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.quadraticCurveTo(5, 35, 0, 50);
      ctx.stroke();

      // Leaf (পাতা)
      ctx.fillStyle = '#2F855A';
      ctx.beginPath();
      ctx.ellipse(12, 32, 10, 6, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Leaf 2
      ctx.beginPath();
      ctx.ellipse(-14, 25, 8, 5, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();

      // Petals (পাপড়ি)
      const numPetals = 6;
      ctx.fillStyle = '#ED64A6'; // Pink petals
      for (let i = 0; i < numPetals; i++) {
        ctx.rotate((Math.PI * 2) / numPetals);
        ctx.beginPath();
        // Draw petal circle away from center
        ctx.arc(0, -22, 16, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#F687B3'; // Alternate soft accent
        ctx.beginPath();
        ctx.arc(0, -22, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ED64A6';
      }

      // Yellow Center (ফুলের হলুদ কেন্দ্র)
      ctx.fillStyle = '#ECC94B';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  },
  {
    id: 'sunset',
    nameBn: 'বিকেলের সমুদ্র',
    nameEn: 'Sunset Sea',
    draw: (ctx: CanvasRenderingContext2D, size: number) => {
      // Sky Gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, size * 0.75);
      skyGrad.addColorStop(0, '#553C9A'); // Deep purple top
      skyGrad.addColorStop(0.4, '#D69E2E'); // Orange sky
      skyGrad.addColorStop(0.7, '#E53E3E'); // Red near horizon
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, size, size);

      // Glowing Sun (সূর্য)
      ctx.fillStyle = '#FFFBEC';
      ctx.beginPath();
      ctx.arc(size / 2, size * 0.55, size * 0.22, 0, Math.PI, true);
      ctx.fill();

      // Reflection of sun
      ctx.fillStyle = '#FEEBC8';
      ctx.fillRect(size * 0.4, size * 0.6, size * 0.2, size * 0.05);
      ctx.fillRect(size * 0.35, size * 0.66, size * 0.3, size * 0.04);

      // Sea Waves at the bottom (সমুদ্র এবং ঢেউ)
      ctx.fillStyle = '#1A365D'; // Dark blue sea
      ctx.fillRect(0, size * 0.58, size, size * 0.42);

      ctx.fillStyle = '#2A4365';
      ctx.beginPath();
      ctx.arc(size * 0.25, size * 0.7, size * 0.15, 0, Math.PI * 2);
      ctx.arc(size * 0.75, size * 0.8, size * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  {
    id: 'star',
    nameBn: 'ম্যাজিক তারা',
    nameEn: 'Magic Star',
    draw: (ctx: CanvasRenderingContext2D, size: number) => {
      // Dark magical background
      ctx.fillStyle = '#1A202C';
      ctx.fillRect(0, 0, size, size);

      // Little stars or light details
      ctx.fillStyle = '#718096';
      ctx.fillRect(size * 0.15, size * 0.15, 2, 2);
      ctx.fillRect(size * 0.82, size * 0.2, 3, 3);
      ctx.fillRect(size * 0.22, size * 0.8, 2, 2);
      ctx.fillRect(size * 0.8, size * 0.75, 4, 4);

      // Draw a gold star
      ctx.save();
      ctx.translate(size / 2, size / 2 + size * 0.05); // slightly push down as stars can feel top-heavy
      
      const cx = 0;
      const cy = 0;
      const spikes = 5;
      const outerRadius = size * 0.4;
      const innerRadius = size * 0.17;

      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;

      ctx.fillStyle = '#D69E2E'; // Outer gold
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(cx, cy - outerRadius);
      ctx.closePath();
      ctx.fill();

      // Inner Star Highlight
      rot = (Math.PI / 2) * 3;
      ctx.fillStyle = '#FAF089'; // Bright yellow inner
      ctx.beginPath();
      ctx.moveTo(cx, cy - outerRadius * 0.6);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * (outerRadius * 0.6);
        y = cy + Math.sin(rot) * (outerRadius * 0.6);
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * (innerRadius * 0.6);
        y = cy + Math.sin(rot) * (innerRadius * 0.6);
        ctx.lineTo(x, y);
        rot += step;
      }
      ctx.lineTo(cx, cy - outerRadius * 0.6);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  },
  {
    id: 'panda',
    nameBn: 'গোলগাল পান্ডা',
    nameEn: 'Cute Panda',
    draw: (ctx: CanvasRenderingContext2D, size: number) => {
      // Soft green forest background
      ctx.fillStyle = '#F0FDF4';
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(size / 2, size / 2 + size * 0.05);
      ctx.scale(size / 100, size / 100);

      // Ears (কান) - Dark gray/black
      ctx.fillStyle = '#2D3748';
      ctx.beginPath();
      ctx.arc(-28, -25, 12, 0, Math.PI * 2);
      ctx.arc(28, -25, 12, 0, Math.PI * 2);
      ctx.fill();

      // Head (মাথা) - White
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2D3748';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyepatches (চোখের কালো দাগ)
      ctx.fillStyle = '#2D3748';
      ctx.beginPath();
      ctx.ellipse(-15, -4, 11, 7, Math.PI / 6, 0, Math.PI * 2);
      ctx.ellipse(15, -4, 11, 7, -Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();

      // Eyeballs (সাদা মনি)
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-13, -4, 3, 0, Math.PI * 2);
      ctx.arc(13, -4, 3, 0, Math.PI * 2);
      ctx.fill();

      // Rosy Cheeks (গোলাপি গাল)
      ctx.fillStyle = '#FED7D7';
      ctx.beginPath();
      ctx.arc(-24, 10, 6, 0, Math.PI * 2);
      ctx.arc(24, 10, 6, 0, Math.PI * 2);
      ctx.fill();

      // Nose & Mouth (নাক ও মুখ)
      ctx.fillStyle = '#1A202C';
      ctx.beginPath();
      ctx.ellipse(0, 6, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smiling mouth lines
      ctx.strokeStyle = '#1A202C';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-2, 11, 2, Math.PI, 0, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(2, 11, 2, Math.PI, 0, true);
      ctx.stroke();

      ctx.restore();
    }
  }
];

/**
 * Renders a programmatic template to pixel & palette grid
 */
export function processTemplateToGrid(
  templateId: string,
  size: number,
  colorCount: number,
  onImageReady: (img: HTMLImageElement) => void
) {
  const template = SAMPLE_TEMPLATES.find(t => t.id === templateId) || SAMPLE_TEMPLATES[0];
  
  const canvas = document.createElement('canvas');
  const sizeWithBuffer = Math.max(size, 256); // draw at high res first to keep lines beautiful
  canvas.width = sizeWithBuffer;
  canvas.height = sizeWithBuffer;
  
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Clear & draw
    ctx.clearRect(0, 0, sizeWithBuffer, sizeWithBuffer);
    template.draw(ctx, sizeWithBuffer);
    
    // Convert to Image source so we can process it like an uploaded image
    const dataUrl = canvas.toDataURL();
    const img = new Image();
    img.onload = () => {
      onImageReady(img);
    };
    img.src = dataUrl;
  }
}

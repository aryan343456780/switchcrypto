export function compressImageFile(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function createDemoPaymentSlip(
  amount: number,
  currency: string,
  upiId: string,
  utr: string
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 520, 360);

  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(260, 68, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✓', 260, 77);

  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('UPI Payment Successful', 260, 126);

  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(`${currency} ${amount.toLocaleString()}`, 260, 174);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '15px sans-serif';
  ctx.fillText(`Paid to: ${upiId}`, 260, 224);
  ctx.fillText(`UPI Ref / UTR: ${utr}`, 260, 254);
  ctx.fillText(`Date: ${new Date().toLocaleString()}`, 260, 284);

  ctx.fillStyle = '#5D5FEF';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Verified Sample Receipt (Demo)', 260, 326);

  return canvas.toDataURL('image/jpeg', 0.85);
}

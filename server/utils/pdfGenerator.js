const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Ensure reports directory exists
const reportsDir = path.join(__dirname, '../public/reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

/**
 * Generate PDF Analytics Report
 * @param {Object} data - Contains analytics aggregates and history
 * @returns {Promise<String>} - Path to the generated PDF file
 */
const generateAnalyticsPDF = (data) => {
  return new Promise((resolve, reject) => {
    try {
      const fileName = `report-${Date.now()}.pdf`;
      const filePath = path.join(reportsDir, fileName);
      const doc = new PDFDocument({ margin: 50 });

      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // Header Block
      doc.rect(0, 0, 612, 120).fill('#1e1b4b'); // deep indigo banner
      doc.fillColor('#ffffff').fontSize(24).text('SOCIAL ANALYTICS REPORT', 50, 40, { characterSpacing: 1 });
      doc.fontSize(10).text(`Generated on: ${new Date().toLocaleDateString()} | Strategy Overview`, 50, 75);

      // Reset text options
      doc.fillColor('#1f2937');
      
      // Section 1: Executive Summary
      doc.fontSize(16).text('Executive Summary', 50, 150, { underline: true });
      doc.fontSize(11).text(
        'This report summarizes performance across all connected social channels, highlighting follower counts, audience interactions, and posting outcomes.',
        50, 175
      );

      // KPI Grid Layout
      doc.rect(50, 210, 150, 60).stroke('#e5e7eb');
      doc.fontSize(9).text('TOTAL FOLLOWERS', 60, 220);
      doc.fontSize(16).fillColor('#4f46e5').text(data.totalFollowers.toLocaleString(), 60, 235);

      doc.rect(220, 210, 150, 60).stroke('#e5e7eb');
      doc.fillColor('#1f2937').fontSize(9).text('TOTAL POSTS', 230, 220);
      doc.fontSize(16).fillColor('#10b981').text(data.totalPosts.toLocaleString(), 230, 235);

      doc.rect(390, 210, 150, 60).stroke('#e5e7eb');
      doc.fillColor('#1f2937').fontSize(9).text('AVG ENGAGEMENT RATE', 400, 220);
      doc.fontSize(16).fillColor('#f59e0b').text(`${data.avgEngagementRate.toFixed(2)}%`, 400, 235);

      // Reset fill
      doc.fillColor('#1f2937');

      // Section 2: Platform Breakdown
      doc.fontSize(16).text('Performance by Platform', 50, 300, { underline: true });
      
      let yOffset = 330;
      doc.fontSize(10);
      
      // Table Header
      doc.text('Platform', 50, yOffset, { bold: true });
      doc.text('Audience', 150, yOffset, { bold: true });
      doc.text('Impressions', 250, yOffset, { bold: true });
      doc.text('Engagement Count', 370, yOffset, { bold: true });
      
      doc.moveTo(50, yOffset + 15).lineTo(550, yOffset + 15).stroke('#d1d5db');
      
      yOffset += 25;

      for (const plat of data.platforms) {
        doc.text(plat.name, 50, yOffset);
        doc.text(plat.followers.toLocaleString(), 150, yOffset);
        doc.text(plat.impressions.toLocaleString(), 250, yOffset);
        doc.text(plat.engagement.toLocaleString(), 370, yOffset);
        
        doc.moveTo(50, yOffset + 15).lineTo(550, yOffset + 15).stroke('#f3f4f6');
        yOffset += 25;
      }

      // Footer
      doc.fontSize(8).fillColor('#9ca3af').text('Confidential Document - Social Media Analytics Suite', 50, 720, { align: 'center' });

      doc.end();

      stream.on('finish', () => {
        resolve(fileName);
      });

      stream.on('error', (err) => {
        reject(err);
      });
    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateAnalyticsPDF
};

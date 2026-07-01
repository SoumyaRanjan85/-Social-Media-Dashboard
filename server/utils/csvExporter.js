const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const path = require('path');
const fs = require('fs');

// Ensure reports directory exists
const reportsDir = path.join(__dirname, '../public/reports');
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

/**
 * Export analytics history to CSV
 * @param {Array<Object>} records - The formatted row records to write
 * @returns {Promise<String>} - Path to the generated CSV file
 */
const exportAnalyticsCSV = (records) => {
  const fileName = `report-${Date.now()}.csv`;
  const filePath = path.join(reportsDir, fileName);

  const csvWriter = createCsvWriter({
    path: filePath,
    header: [
      { id: 'platform', title: 'PLATFORM' },
      { id: 'content', title: 'CONTENT' },
      { id: 'status', title: 'STATUS' },
      { id: 'publishedAt', title: 'PUBLISHED_AT' },
      { id: 'impressions', title: 'IMPRESSIONS' },
      { id: 'reach', title: 'REACH' },
      { id: 'engagement', title: 'ENGAGEMENT' },
      { id: 'likes', title: 'LIKES' },
      { id: 'comments', title: 'COMMENTS' },
      { id: 'shares', title: 'SHARES' }
    ]
  });

  return csvWriter.writeRecords(records)
    .then(() => fileName);
};

module.exports = {
  exportAnalyticsCSV
};

#!/bin/bash
# Quick CSS restoration script for TextRay

echo "Checking globals.css file..."
if [ ! -s "src/styles/globals.css" ]; then
    echo "âš ï¸  globals.css is empty or missing!"
    echo "í´„ Restoring from backup..."
    cp src/styles/globals.css.backup src/styles/globals.css
    # Remove the backup timestamp line
    head -n -1 src/styles/globals.css > temp.css && mv temp.css src/styles/globals.css
    echo "âœ… CSS file restored successfully!"
    echo "í³Š File size: $(wc -c < src/styles/globals.css) bytes"
    echo "í³ Line count: $(wc -l < src/styles/globals.css) lines"
else
    echo "âœ… globals.css is healthy!"
    echo "í³Š File size: $(wc -c < src/styles/globals.css) bytes"
    echo "í³ Line count: $(wc -l < src/styles/globals.css) lines"
fi

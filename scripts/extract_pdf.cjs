const fs = require('fs');
const pdf = require('pdf-parse');

const dataBuffer = fs.readFileSync('masked_singer_complete_list.pdf');

pdf(dataBuffer).then(function (data) {
    console.log(data.text);
});

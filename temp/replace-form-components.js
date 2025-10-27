function replaceFormComponents(content) {
    return content
        .replace(/<FormItem/g, '<SimpleFormItem')
        .replace(/<\/FormItem>/g, '</SimpleFormItem>')
        .replace(/<FormLabel/g, '<SimpleFormLabel')
        .replace(/<\/FormLabel>/g, '</SimpleFormLabel>')
        .replace(/<FormDescription/g, '<SimpleFormDescription')
        .replace(/<\/FormDescription>/g, '</SimpleFormDescription>')
        .replace(/<FormMessage/g, '<SimpleFormMessage')
        .replace(/<\/FormMessage>/g, '</SimpleFormMessage>');
}

const fs = require('fs');
const path = require('path');

const filePath = 'd:/Projects/excellenta/app/admin/settings/page.tsx';

fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
        console.error('Error reading file:', err);
        return;
    }
    
    const result = replaceFormComponents(data);
    
    fs.writeFile(filePath, result, 'utf8', (err) => {
        if (err) {
            console.error('Error writing file:', err);
            return;
        }
        console.log('File has been updated successfully.');
    });
});

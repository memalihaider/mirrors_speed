# File Upload Limits Configuration

## Overview
This document outlines the file upload limits configured for the Hostinger VPS deployment to resolve "file too large" errors.

## File Size Limits

### Video Files (sectionVideo)
- **Maximum Size**: 128MB
- **Purpose**: Course lesson videos
- **Supported Formats**: MP4, WebM, MOV, AVI, MKV, FLV, WMV, M4V, 3GP, OGV, MPG, MPEG

### Image Files
- **Maximum Size**: 10MB
- **Types**: Course banners, profile photos, ID cards, transaction images
- **Supported Formats**: JPG, JPEG, PNG, WebP, GIF, BMP, TIFF, SVG

### Document Files (sectionResource)
- **Maximum Size**: 50MB
- **Purpose**: PDFs, documents, presentations, spreadsheets
- **Supported Formats**: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, RTF, ODT, ODS, ODP

## Configuration Files Updated

### 1. API Route (`/app/api/upload/route.ts`)
- Added file size validation before upload
- Returns clear error messages with size details
- HTTP 413 status code for oversized files

### 2. Next.js Config (`next.config.mjs`)
- Set API body size limit to 150MB
- Added basic-ftp to external packages
- Configured for App Router compatibility

### 3. Environment Variables (`.env`)
- Updated MAX_VIDEO_SIZE to 128MB
- Set overall MAX_FILE_SIZE to 150MB
- Added specific limits for each file type

### 4. Apache Configuration (`.htaccess`)
- Set PHP upload limits to 150MB
- Configured execution time limits
- Added security headers and MIME types
- Enabled compression and caching

### 5. PHP Configuration (`.user.ini`)
- Override PHP settings for shared hosting
- Set upload_max_filesize and post_max_size to 150MB
- Configured memory and execution time limits

## Server Configuration Files

### `.htaccess` (Apache Configuration)
Configures Apache server settings for large file uploads:
- PHP upload limits (150MB)
- Execution timeouts (300 seconds)
- Memory limits (256MB)
- Request body limits (LimitRequestBody)
- ModSecurity settings
- MIME type definitions
- Compression and caching rules
- Request timeout configurations

### `.user.ini` (PHP Configuration for Shared Hosting)
Overrides PHP settings in shared hosting environments:
- `upload_max_filesize = 150M`
- `post_max_size = 150M`
- `max_execution_time = 300`
- `max_input_time = 300`
- `memory_limit = 256M`

### `php.ini` (Alternative PHP Configuration)
Comprehensive PHP configuration file for VPS environments:
- File upload settings (150MB limits)
- Execution time settings (300 seconds)
- Memory settings (256MB)
- Security settings (disabled dangerous functions)
- Performance optimizations (OPcache settings)
- Error logging configuration

### `web.config` (IIS Configuration)
For Windows/IIS hosting environments:
- Request filtering limits (157286400 bytes)
- HTTP headers for security
- Static content caching
- MIME type mappings
- Custom error pages for 413 errors

## Deployment Notes

### For Hostinger VPS

1. **Upload Configuration Files**: Upload the following files to your Hostinger VPS root directory:
   - `.htaccess` (Apache configuration)
   - `.user.ini` (PHP configuration for shared hosting)
   - `php.ini` (Alternative PHP configuration)
   - `web.config` (IIS configuration, if applicable)
   - Updated `next.config.mjs`
   - Updated API routes

2. **Wait for Changes**: PHP configuration changes may take 5-15 minutes to take effect.

3. **Verify Settings**: Create a temporary PHP file to check current settings:
   ```php
   <?php
   echo "Upload Max Filesize: " . ini_get('upload_max_filesize') . "<br>";
   echo "Post Max Size: " . ini_get('post_max_size') . "<br>";
   echo "Max Execution Time: " . ini_get('max_execution_time') . "<br>";
   echo "Memory Limit: " . ini_get('memory_limit') . "<br>";
   echo "Max File Uploads: " . ini_get('max_file_uploads') . "<br>";
   echo "Max Input Vars: " . ini_get('max_input_vars') . "<br>";
   ?>
   ```

4. **Troubleshooting 413 Errors**:
   - Ensure all configuration files are in the root directory
   - Check file permissions (644 for config files)
   - Verify Apache/Nginx is reading the .htaccess file
   - Test with smaller files first to isolate the issue
   - Check server error logs for specific error messages

5. **Monitor Resources**: Large file uploads consume server resources. Monitor your VPS performance.

6. **Contact Support**: If 413 errors persist after following all steps, contact Hostinger support to verify:
   - Server-level upload limits
   - Apache/Nginx configuration
   - PHP-FPM settings
   - ModSecurity rules

### Error Handling
- Files exceeding limits will show clear error messages
- Upload progress is tracked and displayed to users
- Failed uploads are cleaned up automatically

## Testing

To test the upload limits:
1. Try uploading a video file larger than 128MB (should fail)
2. Try uploading a video file smaller than 128MB (should succeed)
3. Verify error messages are user-friendly
4. Check that files are properly stored in Hostinger uploads directory

## Troubleshooting

### "File too large" errors
1. Check if file exceeds the configured limits
2. Verify Next.js configuration is applied
3. Ensure environment variables are set correctly
4. Check server-level upload limits

### Upload failures
1. Verify FTP credentials in environment variables
2. Check network connectivity to Hostinger
3. Ensure upload directories exist on the server
4. Monitor server disk space

## Future Considerations

- Consider implementing file compression for videos
- Add progress indicators for large file uploads
- Implement chunked uploads for very large files
- Add CDN integration for better performance
- Monitor and optimize storage usage
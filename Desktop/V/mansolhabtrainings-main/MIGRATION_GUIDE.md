# Migration from Mux + UploadThing to Local Storage

This guide explains the changes made to replace Mux and UploadThing with local file storage.

## What Changed

### 🔄 **Replaced Services**
- **Mux** → HTML5 Video Player with custom controls
- **UploadThing** → Custom file upload API storing files locally

### 📁 **File Storage**
- Files are now stored in `public/uploads/` directory
- Organized by upload type: `courseBanner`, `sectionVideo`, etc.
- Files are served directly from your server

### 🗄️ **Database Changes**
- Removed `MuxData` table
- Added `videoDuration` and `videoSize` fields to `Section` table
- Video URLs now point to local files instead of Mux playback IDs

## Migration Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Database Migration
```bash
npx prisma db push
```

### 3. Create Upload Directories
```bash
mkdir -p public/uploads/courseBanner
mkdir -p public/uploads/sectionVideo
mkdir -p public/uploads/sectionResource
mkdir -p public/uploads/transactionImage
mkdir -p public/uploads/idCardFront
mkdir -p public/uploads/idCardBack
mkdir -p public/uploads/personalPhoto
```

### 4. Update Environment Variables
Remove these from your `.env`:
```
UPLOADTHING_SECRET=
UPLOADTHING_APP_ID=
MUX_TOKEN_ID=
MUX_TOKEN_SECRET=
```

Add these (optional):
```
MAX_FILE_SIZE=500MB
UPLOAD_DIR=public/uploads
```

### 5. Re-upload Existing Content
⚠️ **Important**: Existing videos and images will need to be re-uploaded using the new system.

## New Features

### 📹 **Custom Video Player**
- HTML5 video with custom controls
- Progress tracking
- Resume from last position
- Fullscreen support
- Volume controls

### 📤 **File Upload System**
- Drag & drop interface
- File type validation
- Size limits
- Automatic file organization

### 💾 **Local Storage Benefits**
- No monthly fees for Mux/UploadThing
- Full control over files
- No external dependencies
- Faster local development

## File Structure

```
public/
└── uploads/
    ├── courseBanner/     # Course thumbnail images
    ├── sectionVideo/     # Course lesson videos
    ├── sectionResource/  # PDFs, documents, etc.
    ├── transactionImage/ # Payment proofs
    ├── idCardFront/      # ID card front images
    ├── idCardBack/       # ID card back images
    └── personalPhoto/    # Profile pictures
```

## API Endpoints

### Upload Files
```
POST /api/upload
Content-Type: multipart/form-data

Body:
- file: File to upload
- uploadType: Type of upload (courseBanner, sectionVideo, etc.)
```

### Serve Files
```
GET /uploads/{uploadType}/{filename}
```

## Important Notes

1. **Backup**: Make sure to backup your existing data before migration
2. **Re-upload**: All existing videos and images need to be re-uploaded
3. **Storage**: Monitor disk space as files are stored locally
4. **CDN**: Consider adding a CDN like Cloudflare for better performance
5. **Cleanup**: Old Mux assets and UploadThing files can be deleted

## Troubleshooting

### Upload Fails
- Check file permissions on `public/uploads/` directory
- Verify file size limits
- Check available disk space

### Videos Don't Play
- Ensure video files are in supported formats (MP4, WebM, OGG)
- Check file paths are correct
- Verify files exist in the uploads directory

### Performance Issues
- Consider video compression for large files
- Implement lazy loading for images
- Add CDN for better global performance

## Support

If you encounter issues during migration, check:
1. File permissions
2. Database connection
3. Upload directory structure
4. Environment variables
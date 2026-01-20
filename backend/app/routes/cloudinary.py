from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from app.config import settings
from app.dependencies import get_current_user
from app.models import User
from datetime import datetime
import cloudinary
import cloudinary.uploader
import cloudinary.api

router = APIRouter(prefix="/cloudinary", tags=["Cloudinary"])

# Configure Cloudinary with settings from config
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True
)


@router.post("/upload")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload an image to Cloudinary.
    
    - Validates file type and size based on settings
    - Adds metadata with user info for tracking
    - Only authenticated users can upload
    
    Returns:
        dict: Image URL, public_id, and metadata
    """
    # Validate Cloudinary configuration
    if not settings.CLOUDINARY_API_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Cloudinary not configured"
        )
    
    # Validate file type using config
    allowed_formats = settings.CLOUDINARY_ALLOWED_FORMATS
    file_extension = file.filename.split('.')[-1].lower() if file.filename else ''
    content_type_map = {
        'jpg': 'image/jpeg',
        'jpeg': 'image/jpeg',
        'png': 'image/png',
        'gif': 'image/gif',
        'webp': 'image/webp'
    }
    
    if file_extension not in allowed_formats:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file format. Allowed: {', '.join(allowed_formats)}"
        )
    
    expected_content_type = content_type_map.get(file_extension)
    if file.content_type != expected_content_type:
        raise HTTPException(
            status_code=400,
            detail=f"File content type doesn't match extension"
        )
    
    # Validate file size using config
    contents = await file.read()
    max_size = settings.CLOUDINARY_MAX_FILE_SIZE
    if len(contents) > max_size:
        max_mb = max_size / (1024 * 1024)
        raise HTTPException(
            status_code=400,
            detail=f"File size exceeds {max_mb}MB limit"
        )
    
    try:
        # Upload to Cloudinary with metadata
        result = cloudinary.uploader.upload(
            contents,
            folder="visiter/tasks",
            resource_type="image",
            # Add metadata for tracking
            context={
                "uploaded_by": current_user.email,
                "user_id": str(current_user.id),
                "user_role": current_user.role.value,
                "upload_date": str(datetime.now())
            }
        )
        
        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
            "width": result.get("width"),
            "height": result.get("height"),
            "format": result.get("format"),
            "size": result.get("bytes"),
            "uploaded_by": current_user.email
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error uploading image: {str(e)}"
        )


@router.delete("/delete/{public_id}")
async def delete_image(
    public_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Elimina una imagen de Cloudinary.
    
    Args:
        public_id: El public_id de Cloudinary (ej: visiter/tasks/abc123)
    """
    try:
        result = cloudinary.uploader.destroy(public_id)
        return {"message": "Image deleted successfully", "result": result}
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error deleting image: {str(e)}"
        )

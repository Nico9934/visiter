from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from app.database import get_settings
from app.dependencies import get_current_user
from app.models import User
import cloudinary
import cloudinary.uploader
import cloudinary.api

router = APIRouter(prefix="/cloudinary", tags=["Cloudinary"])

settings = get_settings()

# Configurar Cloudinary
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
    Sube una imagen a Cloudinary.
    
    Acepta archivos jpg, jpeg, png, webp hasta 5MB.
    """
    if not settings.CLOUDINARY_API_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Cloudinary not configured"
        )
    
    # Validar tipo de archivo
    allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(allowed_types)}"
        )
    
    # Validar tamaño (5MB máximo)
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:  # 5MB
        raise HTTPException(
            status_code=400,
            detail="File size exceeds 5MB limit"
        )
    
    try:
        # Subir a Cloudinary
        result = cloudinary.uploader.upload(
            contents,
            folder="visiter/tasks",
            resource_type="image"
        )
        
        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
            "width": result.get("width"),
            "height": result.get("height"),
            "format": result.get("format")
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

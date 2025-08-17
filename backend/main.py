import uvicorn
import os
import shutil
import sys
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import subprocess
from pathlib import Path

# --- App Initialization ---
app = FastAPI()

# --- CORS Middleware ---
# This allows our React frontend to communicate with this backend.
origins = [
    "http://localhost",
    "http://localhost:3000", # The default address for React apps
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Static File Serving ---
# This makes the 'processed_stems' directory accessible to the browser.
output_dir = "processed_stems"
os.makedirs(output_dir, exist_ok=True)
app.mount(f"/{output_dir}", StaticFiles(directory=output_dir), name="stems")


@app.get("/")
def read_root():
    """ A simple endpoint to check if the server is running. """
    return {"status": "ok", "message": "Backend is running!"}


@app.post("/separate")
async def separate_audio_endpoint(file: UploadFile = File(...)):
    """
    This is the main endpoint that receives an audio file, processes it with Demucs,
    and returns the paths to the separated audio stems.
    """
    temp_upload_path = None # Define here to access in finally block
    try:
        # --- 1. Save the uploaded file ---
        # We save the uploaded file to a temporary location to process it.
        temp_upload_path = os.path.join(output_dir, file.filename)
        with open(temp_upload_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        print(f"File '{file.filename}' uploaded successfully.")

        # --- 2. Process the audio file with Demucs ---
        print(f"Starting separation for '{file.filename}'...")

        # The command to execute. Using -n to be explicit about the model name.
        model_name = "htdemucs_ft"
        command = [
            sys.executable, "-m", "demucs",
            "-n", model_name,
            "-o", output_dir, # The main output directory
            temp_upload_path # The path to the uploaded file
        ]

        try:
            # This runs the command and waits for it to finish.
            # It will print progress in your backend terminal.
            # Using capture_output=True and text=True helps in debugging.
            result = subprocess.run(command, check=True, capture_output=True, text=True)
            print("Demucs processing finished successfully.")
            print(f"Demucs output:\n{result.stdout}")
        except subprocess.CalledProcessError as e:
            # This catches errors if demucs fails for some reason.
            # We print both stdout and stderr for complete debugging info.
            print(f"Demucs failed with error:\n{e.stderr}")
            print(f"Demucs standard output (if any):\n{e.stdout}")
            error_detail = f"Audio separation failed. Stderr: {e.stderr}. Stdout: {e.stdout}"
            raise HTTPException(status_code=500, detail=error_detail)

        # --- 3. Find the output files and return their paths ---
        base_filename = Path(file.filename).stem

        # Demucs creates a sub-folder named after the model, e.g., "htdemucs_ft"
        model_output_folder = Path(output_dir) / model_name / base_filename

        if not model_output_folder.exists():
            raise HTTPException(status_code=500, detail="Separation complete, but output folder not found.")

        response_stems = {}
        for stem_file in model_output_folder.glob("*.wav"):
            stem_name = stem_file.stem # e.g., 'vocals', 'drums'
            # The path needs to be relative to the server root for the frontend to use.
            # e.g., /processed_stems/htdemucs_ft/your_song/vocals.wav
            response_stems[stem_name] = f"/{output_dir}/{model_name}/{base_filename}/{stem_file.name}"
        
        if not response_stems:
             raise HTTPException(status_code=500, detail="No stem files were generated.")

        return {"stems": response_stems}

    except Exception as e:
        # If anything else goes wrong, return a 500 error.
        print(f"An unexpected error occurred: {e}")
        raise HTTPException(status_code=500, detail=f"An unexpected error occurred during processing: {str(e)}")
    finally:
        # --- 4. Cleanup ---
        # Clean up the original uploaded file to save space
        if temp_upload_path and os.path.exists(temp_upload_path):
            os.remove(temp_upload_path)
            print(f"Cleaned up temporary file: {temp_upload_path}")


# This is for running the app directly for debugging
if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

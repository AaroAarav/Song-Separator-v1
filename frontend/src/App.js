import React, { useState, useCallback } from 'react';
import axios from 'axios';

// --- Styling (can be moved to a separate App.css file) ---
const styles = `
  :root {
    --primary-color: #6a11cb;
    --secondary-color: #2575fc;
    --background-color: #121212;
    --surface-color: #1e1e1e;
    --text-color: #e0e0e0;
    --text-color-secondary: #b0b0b0;
    --error-color: #cf6679;
  }

  .App {
    text-align: center;
    background-color: var(--background-color);
    color: var(--text-color);
    min-height: 100vh;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  }

  .App-header {
    background: linear-gradient(45deg, var(--primary-color), var(--secondary-color));
    padding: 40px 20px;
    border-bottom: 1px solid #333;
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  }

  .App-header h1 {
    margin: 0;
    font-size: 2.5rem;
    font-weight: 700;
  }

  .App-header p {
    margin-top: 10px;
    font-size: 1.1rem;
    color: var(--text-color-secondary);
    max-width: 600px;
    margin-left: auto;
    margin-right: auto;
  }

  .App-main {
    padding: 30px 20px;
  }

  .upload-section {
    background-color: var(--surface-color);
    padding: 30px;
    border-radius: 12px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
    max-width: 500px;
    margin: 0 auto;
  }

  .file-input-wrapper {
    position: relative;
    display: inline-block;
    width: 100%;
    padding: 12px 0;
    border: 2px dashed #444;
    border-radius: 8px;
    background-color: #2a2a2a;
    cursor: pointer;
    transition: background-color 0.2s ease, border-color 0.2s ease;
  }

  .file-input-wrapper:hover {
    background-color: #333;
    border-color: var(--primary-color);
  }

  .file-input-wrapper input[type="file"] {
    position: absolute;
    left: 0;
    top: 0;
    opacity: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }

  .file-input-label {
    font-weight: 500;
  }
  
  .selected-file-name {
    margin-top: 15px;
    font-style: italic;
    color: var(--text-color-secondary);
  }

  .upload-button {
    background: linear-gradient(45deg, var(--primary-color), var(--secondary-color));
    color: white;
    border: none;
    padding: 12px 25px;
    font-size: 1rem;
    font-weight: 600;
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    margin-top: 20px;
  }

  .upload-button:disabled {
    background: #555;
    cursor: not-allowed;
    opacity: 0.7;
  }

  .upload-button:not(:disabled):hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
  }
  
  .error-message {
    color: var(--error-color);
    margin-top: 20px;
    font-weight: 500;
  }

  .loading-container {
    margin-top: 40px;
  }

  .loader {
    border: 4px solid #f3f3f3;
    border-top: 4px solid var(--secondary-color);
    border-radius: 50%;
    width: 50px;
    height: 50px;
    animation: spin 1s linear infinite;
    margin: 0 auto;
  }
  
  .loading-container p {
    margin-top: 15px;
    font-size: 1.1rem;
    color: var(--text-color-secondary);
  }

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .results-section {
    margin-top: 40px;
    max-width: 800px;
    margin-left: auto;
    margin-right: auto;
  }
  
  .results-section h2 {
    font-size: 2rem;
    border-bottom: 2px solid var(--primary-color);
    padding-bottom: 10px;
    margin-bottom: 30px;
  }

  .stem-player {
    background-color: var(--surface-color);
    padding: 20px;
    border-radius: 12px;
    margin-bottom: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 15px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.5);
  }
  
  .stem-player h3 {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 600;
  }

  .stem-player audio {
    width: 100%;
    max-width: 500px;
  }
  
  .stem-player a {
    background-color: #333;
    color: var(--text-color);
    padding: 8px 15px;
    border-radius: 6px;
    text-decoration: none;
    font-weight: 500;
    transition: background-color 0.2s ease;
  }
  
  .stem-player a:hover {
    background-color: var(--primary-color);
  }
`;

// --- React Component ---

// IMPORTANT: This URL must point to your backend server.
const BACKEND_URL = "http://localhost:8000";

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stemUrls, setStemUrls] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setStemUrls(null); // Reset previous results
      setError('');
    }
  };

  const handleUpload = useCallback(async () => {
    if (!selectedFile) {
      setError('Please select a file first!');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);

    setIsProcessing(true);
    setError('');
    setStemUrls(null);

    try {
      // Make the API call to the backend endpoint
      const response = await axios.post(`${BACKEND_URL}/separate`, formData, {
        // Axios will automatically set the correct 'Content-Type' for FormData.
        // Explicitly setting it can sometimes cause issues, so it's often better to omit.
      });
      
      console.log("API Response:", response.data);

      // CRITICAL FIX: The backend likely returns relative paths (e.g., /static/vocals.wav).
      // We must prepend the backend's base URL to make them accessible from the browser.
      const stems = response.data.stems;
      const absoluteUrls = {};
      for (const key in stems) {
        // Ensure the path starts with a slash for clean URL joining
        const path = stems[key].startsWith('/') ? stems[key] : `/${stems[key]}`;
        absoluteUrls[key] = `${BACKEND_URL}${path}`;
      }
      
      setStemUrls(absoluteUrls);

    } catch (err) {
      console.error("Error during API call:", err);
      // Provide a more user-friendly error message by checking the Axios error object.
      if (err.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        setError(err.response.data?.detail || `Server error: ${err.response.status}`);
      } else if (err.request) {
        // The request was made but no response was received (e.g., CORS issue, server down)
        setError('Cannot connect to the server. Please ensure it is running and accessible.');
      } else {
        // Something happened in setting up the request that triggered an Error
        setError('An unexpected error occurred during processing.');
      }
    } finally {
      setIsProcessing(false);
    }
  }, [selectedFile]); // Dependency array for useCallback

  return (
    <>
      <style>{styles}</style>
      <div className="App">
        <header className="App-header">
          <h1>AI Music Separator</h1>
          <p>Upload a song to separate it into vocals, drums, bass, and other instruments.</p>
        </header>

        <main className="App-main">
          <div className="upload-section">
            <div className="file-input-wrapper">
              <input 
                id="file-upload" 
                type="file" 
                onChange={handleFileChange} 
                accept="audio/*" 
                disabled={isProcessing}
              />
              <label htmlFor="file-upload" className="file-input-label">
                {selectedFile ? 'Change file' : 'Click to choose an audio file'}
              </label>
            </div>
            
            {selectedFile && <p className="selected-file-name">{selectedFile.name}</p>}

            <button className="upload-button" onClick={handleUpload} disabled={isProcessing || !selectedFile}>
              {isProcessing ? 'Processing...' : 'Separate Audio'}
            </button>
          </div>

          {error && <p className="error-message">{error}</p>}

          {isProcessing && (
            <div className="loading-container">
              <div className="loader"></div>
              <p>Processing your audio. This may take a few minutes...</p>
            </div>
          )}

          {stemUrls && (
            <div className="results-section">
              <h2>Results</h2>
              {Object.entries(stemUrls).map(([name, url]) => (
                <div key={name} className="stem-player">
                  <h3>{name.charAt(0).toUpperCase() + name.slice(1)}</h3>
                  <audio controls src={url} preload="auto" />
                  <a href={url} download={`${selectedFile.name.split('.')[0]}_${name}.wav`}>Download</a>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default App;

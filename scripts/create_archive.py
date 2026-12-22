import os
import zipfile
import tarfile

workspace_dir = "/app/applet"
public_dir = os.path.join(workspace_dir, "public")
dist_dir = os.path.join(workspace_dir, "dist")
os.makedirs(public_dir, exist_ok=True)
os.makedirs(dist_dir, exist_ok=True)

zip_output_path = os.path.join(public_dir, "bcl-hrms-source-code.zip")
dist_zip_output_path = os.path.join(dist_dir, "bcl-hrms-source-code.zip")

# Exclude patterns
exclude_dirs = {
    'node_modules',
    'dist',
    '.git',
    '.cache',
    '__pycache__',
    '.temp',
    '.vercel',
    '.data'
}

exclude_files = {
    'bcl-hrms-source-code.zip',
    'bcl-hrms-source-code.tar.gz'
}

def should_exclude(rel_path):
    parts = rel_path.split(os.sep)
    for p in parts:
        if p in exclude_dirs:
            return True
        if p.startswith('.'):
            # allow .env.example, .gitignore
            if p not in ['.env.example', '.gitignore', '.eslintrc.json']:
                return True
    filename = os.path.basename(rel_path)
    if filename in exclude_files:
        return True
    if filename.endswith('.pyc'):
        return True
    return False

print("Creating ZIP file...")
count = 0
with zipfile.ZipFile(zip_output_path, 'w', compression=zipfile.ZIP_DEFLATED) as zipf:
    for root, dirs, files in os.walk(workspace_dir):
        # modify dirs in place to prune excluded dirs
        dirs[:] = [d for d in dirs if d not in exclude_dirs and not (d.startswith('.') and d not in ['.github'])]
        for f in files:
            full_path = os.path.join(root, f)
            rel_path = os.path.relpath(full_path, workspace_dir)
            if not should_exclude(rel_path):
                zipf.write(full_path, arcname=rel_path)
                count += 1

# Also copy to dist directory so it's instantly served if production dist is being served
import shutil
shutil.copyfile(zip_output_path, dist_zip_output_path)

file_size_kb = os.path.getsize(zip_output_path) / 1024
print(f"Successfully packaged {count} files into {zip_output_path} ({file_size_kb:.1f} KB)")
print(f"Copied to {dist_zip_output_path}")

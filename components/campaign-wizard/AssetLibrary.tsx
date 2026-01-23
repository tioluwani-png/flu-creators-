'use client'

import { useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import type { CampaignAsset } from '@/lib/types/campaign-wizard'

interface AssetLibraryProps {
  assets: CampaignAsset[]
  onUpdate: (assets: CampaignAsset[]) => void
}

export default function AssetLibrary({ assets, onUpdate }: AssetLibraryProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newAssets: CampaignAsset[] = acceptedFiles.map((file) => ({
        id: `${Date.now()}-${Math.random()}`,
        type: file.type.startsWith('video/') ? 'video' : file.type.startsWith('image/') ? 'image' : 'logo',
        name: file.name,
        url: URL.createObjectURL(file),
        file,
        size: file.size
      }))

      onUpdate([...assets, ...newAssets])
    },
    [assets, onUpdate]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'video/*': ['.mp4', '.mov', '.avi', '.webm']
    },
    maxSize: 100 * 1024 * 1024 // 100MB
  })

  const removeAsset = (id: string) => {
    onUpdate(assets.filter((asset) => asset.id !== id))
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const getAssetIcon = (type: string) => {
    switch (type) {
      case 'video':
        return '🎥'
      case 'image':
        return '🖼️'
      case 'logo':
        return '🎨'
      default:
        return '📁'
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Upload Brand Assets
          </h2>
          <p className="text-gray-600 text-lg">
            Provide logos, product images, or hook video snippets for creators
          </p>
        </div>

        {/* Drag and Drop Area */}
        <div
          {...getRootProps()}
          className={`border-3 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
            isDragActive
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'
          }`}
        >
          <input {...getInputProps()} />

          <motion.div
            animate={isDragActive ? { scale: 1.05 } : { scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <div className="text-6xl mb-4">
              {isDragActive ? '📥' : '☁️'}
            </div>

            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
            </h3>

            <p className="text-gray-600 mb-4">
              or click to browse your computer
            </p>

            <div className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition">
              <span>📎</span>
              <span>Choose Files</span>
            </div>

            <p className="mt-4 text-sm text-gray-500">
              Supports: Images (PNG, JPG, GIF, WebP) and Videos (MP4, MOV, AVI)
              <br />
              Max file size: 100MB per file
            </p>
          </motion.div>
        </div>

        {/* Uploaded Assets */}
        {assets.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center justify-between">
              <span>Uploaded Assets ({assets.length})</span>
              <button
                onClick={() => onUpdate([])}
                className="text-sm text-red-600 hover:text-red-700"
              >
                Clear All
              </button>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {assets.map((asset) => (
                  <motion.div
                    key={asset.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition"
                  >
                    {/* Preview */}
                    <div className="flex-shrink-0">
                      {asset.type === 'video' ? (
                        <div className="w-16 h-16 bg-purple-100 rounded-lg flex items-center justify-center text-3xl">
                          {getAssetIcon(asset.type)}
                        </div>
                      ) : (
                        <img
                          src={asset.url}
                          alt={asset.name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {asset.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatFileSize(asset.size)}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-100 text-indigo-800 text-xs rounded">
                        {asset.type}
                      </span>
                    </div>

                    {/* Remove Button */}
                    <button
                      onClick={() => removeAsset(asset.id)}
                      className="flex-shrink-0 w-8 h-8 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition"
                    >
                      ×
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Asset Guidelines */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="text-2xl mb-2">🎨</div>
            <h4 className="font-semibold text-gray-900 mb-1">Logos</h4>
            <p className="text-sm text-gray-600">
              High-res brand logos with transparent backgrounds (PNG recommended)
            </p>
          </div>

          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="text-2xl mb-2">🖼️</div>
            <h4 className="font-semibold text-gray-900 mb-1">Product Images</h4>
            <p className="text-sm text-gray-600">
              Clear product shots from multiple angles for creators to reference
            </p>
          </div>

          <div className="p-4 bg-pink-50 border border-pink-200 rounded-lg">
            <div className="text-2xl mb-2">🎥</div>
            <h4 className="font-semibold text-gray-900 mb-1">Hook Videos</h4>
            <p className="text-sm text-gray-600">
              Short clips (3-10 sec) creators can use as video intros
            </p>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-6 p-6 bg-blue-50 border border-blue-200 rounded-xl">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="text-xl">💡</span>
            Asset Tips
          </h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Provide at least one brand logo for creators to use</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Hook videos should be attention-grabbing and brand-aligned</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>More assets give creators flexibility and improve content quality</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>All assets will be accessible to creators once campaign is live</span>
            </li>
          </ul>
        </div>
      </motion.div>
    </div>
  )
}

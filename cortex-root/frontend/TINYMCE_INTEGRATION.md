# Quill.js Integration in Campaign Form

## Overview
The Campaign Form has been updated to use Quill.js instead of the basic HTML contentEditable implementation. This provides a lightweight, fast, and feature-rich editing experience for email campaigns with a clean, modern interface.

## Features Added

### Quill.js Editor
- **Rich Text Editing**: Full WYSIWYG editor with professional-grade features
- **Lightweight & Fast**: Optimized for performance and speed
- **Modern Interface**: Clean, intuitive toolbar with essential formatting options
- **Built-in Features**: 
  - Text formatting (bold, italic, underline, strikethrough)
  - Headings (H1-H6) and paragraph styles
  - Font family and size selection
  - Text and background colors
  - Lists (ordered and unordered) with indentation
  - Text alignment and direction
  - Links, images, and video embedding
  - Blockquotes and code blocks
  - Undo/redo functionality with history management
- **Image Resizing**: Drag and drop to resize images with visual size indicators

### Editor Configuration
- **Snow Theme**: Clean, modern appearance
- **Custom Toolbar**: Comprehensive formatting options
- **Height**: Fixed 400px height for consistent editing experience
- **Placeholder Text**: Helpful guidance for users
- **Clipboard Handling**: Smart paste functionality
- **History Management**: Efficient undo/redo with configurable limits
- **Image Resize Module**: Professional image resizing with size display

## Installation

1. **Install Dependencies**:
   ```bash
   npm install react-quill quill-image-resize-module-react
   ```

2. **Rebuild Docker Containers**:
   ```bash
   docker-compose down
   docker-compose build
   docker-compose up -d
   ```

## Usage

### Accessing the Editor
1. Navigate to the Campaign Form
2. Click on the "Editor" tab
3. The Quill.js editor will be displayed with full functionality

### Key Features
- **Formatting**: Use the toolbar for text formatting, headings, and styling
- **Font Options**: Choose from various font families and sizes
- **Color Selection**: Apply text and background colors
- **Lists**: Create ordered and unordered lists with proper indentation
- **Alignment**: Align text left, center, right, or justify
- **Media**: Insert links, images, and videos
- **Special Elements**: Add blockquotes and code blocks
- **Clean Formatting**: Remove all formatting with the clean button
- **Image Resizing**: Click and drag image corners to resize with real-time size display

### Content Management
- **Real-time Updates**: Content updates as you type
- **HTML Output**: Clean, semantic HTML generation
- **Smart Pasting**: Intelligent clipboard handling
- **History**: Undo/redo with configurable limits
- **Image Control**: Resize images by dragging corners, see dimensions in real-time

## Configuration

### Toolbar Options
The editor includes a comprehensive toolbar with:
- **Headers**: H1-H6 and normal paragraph
- **Text Style**: Bold, italic, underline, strikethrough
- **Colors**: Text color and background color pickers
- **Typography**: Font family and size selection
- **Lists**: Ordered and unordered lists with indentation
- **Layout**: Text alignment and direction
- **Media**: Links, images, and videos
- **Blocks**: Blockquotes and code blocks
- **Utilities**: Clean formatting option

### Modules Configuration
- **Toolbar**: Customizable toolbar with all essential features
- **Clipboard**: Smart paste handling for better content formatting
- **History**: Efficient undo/redo with 1-second delay and 500-step limit
- **Image Resize**: Professional image resizing with size display and toolbar

### Image Resize Features
- **Drag to Resize**: Click and drag image corners to resize
- **Size Display**: Real-time width and height indicators
- **Proportional Scaling**: Maintain aspect ratio while resizing
- **Resize Handles**: Visual handles on image corners and edges
- **Toolbar Integration**: Resize controls integrated with the editor

## Benefits Over Previous Implementation

1. **Lightweight**: Fast loading and efficient performance
2. **Modern Interface**: Clean, intuitive design
3. **Comprehensive Features**: All essential editing capabilities
4. **Mobile Friendly**: Responsive design that works on all devices
5. **Accessibility**: Built-in accessibility features
6. **Maintainability**: Well-documented and actively maintained library
7. **No External Dependencies**: Self-contained without API keys
8. **Customizable**: Easy to modify toolbar and functionality
9. **Image Control**: Professional image resizing capabilities

## Technical Details

### Dependencies
- `react-quill`: React wrapper for Quill.js
- `quill-image-resize-module-react`: Compatible image resizing functionality
- `quill.snow.css`: Snow theme styling

### Integration
- Seamlessly integrated with React state management
- Content updates are handled through the `onChange` event
- HTML content is stored in the `editorContent` state variable
- Custom toolbar configuration for optimal email editing experience
- Custom Quill component with compatible image resize module registration

## Styling

### CSS Classes
The editor uses Quill's Snow theme with:
- Clean, professional appearance
- Consistent spacing and typography
- Responsive design elements
- Custom height configuration (400px)
- Image resize handles and indicators

### Customization
Styling can be customized by:
- Modifying the Quill CSS variables
- Adding custom CSS classes
- Adjusting the toolbar appearance
- Customizing the editor dimensions
- Styling image resize handles and indicators

## Troubleshooting

### Common Issues
1. **Editor Not Loading**: Check if react-quill and quill-image-resize-module-react packages are installed
2. **Styling Issues**: Verify Quill CSS is properly imported
3. **Content Not Saving**: Ensure the onChange handler is working correctly
4. **Toolbar Not Visible**: Check if the modules configuration is correct
5. **Image Resize Not Working**: Verify the image resize module is properly registered

### Performance
- The editor loads quickly without blocking the main application
- Content is processed efficiently as users type
- Large HTML content is handled smoothly
- History management is optimized for performance
- Image resize operations are smooth and responsive

## Future Enhancements

Potential improvements that could be added:
- **Custom Formats**: Email-specific formatting options
- **Template System**: Pre-built email templates
- **Image Upload**: Direct image upload to server
- **Advanced Styling**: Custom CSS classes and styling options
- **Collaboration**: Real-time collaborative editing features
- **Version Control**: Track changes and revert functionality
- **Export Options**: Multiple export formats (HTML, plain text, etc.)
- **Image Optimization**: Automatic image compression and optimization
- **Advanced Image Tools**: Crop, rotate, and filter options

## Migration Notes

### From CKEditor
- Lighter weight and faster performance
- Simpler configuration and setup
- More focused feature set
- Better mobile experience
- Built-in image resizing

### From Basic HTML Editor
- Professional WYSIWYG interface
- Built-in formatting tools
- Better content validation
- Improved user experience
- Comprehensive toolbar options
- Professional image handling

## Browser Support

Quill.js supports all modern browsers:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Internet Explorer 11+

## Image Resizing Usage

### How to Resize Images
1. **Insert an Image**: Use the image button in the toolbar
2. **Click on Image**: Select the image you want to resize
3. **Drag Handles**: Use the corner handles to resize
4. **See Dimensions**: Real-time width and height display
5. **Maintain Aspect Ratio**: Hold Shift while dragging for proportional scaling

### Image Resize Features
- **Corner Handles**: Drag any corner to resize
- **Edge Handles**: Drag edges to resize in one dimension
- **Size Display**: Shows current dimensions while resizing
- **Smooth Resizing**: Real-time visual feedback
- **Professional Look**: Clean, intuitive resize interface

## Compatibility Notes

### Image Resize Module
- Uses `quill-image-resize-module-react` for better React compatibility
- Automatically registers when the component mounts
- Checks for existing module registration to avoid conflicts
- Gracefully handles module loading errors

### React Integration
- Custom component wrapper ensures proper module registration
- Forward ref support for external ref access
- Proper cleanup and error handling
- Compatible with React 16.8+ hooks

import { useMemo } from "react";

export default function HighlightText({ html, query = "", className = "" }) {
  const highlightedHtml = useMemo(() => {
    if (!html) return "";
    
    // If the HTML already contains <mark> tags, it's already highlighted
    if (html.includes("<mark>") || html.includes('<mark ')) {
      return html;
    }
    
    // If no query, return original HTML
    if (!query || query.trim() === "") {
      return html;
    }
    
    // Create a temporary div to parse HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;
    
    // Function to highlight text in text nodes
    const highlightTextInNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        const regex = new RegExp(`(${escapeRegExp(query)})`, "gi");
        
        if (regex.test(text)) {
          const fragment = document.createDocumentFragment();
          let lastIndex = 0;
          let match;
          
          while ((match = regex.exec(text)) !== null) {
            // Add text before the match
            if (match.index > lastIndex) {
              fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
            }
            
            // Add highlighted match
            const mark = document.createElement("mark");
            mark.className = "bg-yellow-200 px-0.5 rounded";
            mark.textContent = match[0];
            fragment.appendChild(mark);
            
            lastIndex = regex.lastIndex;
          }
          
          // Add remaining text
          if (lastIndex < text.length) {
            fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
          }
          
          node.parentNode.replaceChild(fragment, node);
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // Skip certain elements that shouldn't have their content highlighted
        const skipTags = ["SCRIPT", "STYLE", "MARK", "CODE", "PRE"];
        if (!skipTags.includes(node.tagName)) {
          // Process children
          Array.from(node.childNodes).forEach(highlightTextInNode);
        }
      }
    };
    
    // Process all nodes
    Array.from(tempDiv.childNodes).forEach(highlightTextInNode);
    
    return tempDiv.innerHTML;
  }, [html, query]);
  
  if (!highlightedHtml) return null;
  
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: highlightedHtml }}
    />
  );
}

// Helper function to escape special regex characters
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

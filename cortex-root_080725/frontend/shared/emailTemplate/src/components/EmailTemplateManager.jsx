import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Table, Modal, message, Spin, Input } from 'antd';
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import Builder from './builder/Builder';
import MergeTagManager from './mergeTags/MergeTagManager';
import { dynamicApi } from '@/services/dynamicApi';

const API_ENDPOINT = 'email-template/templates/';
const API_EDITENDPOINT = 'email-template/templates';

const EmailTemplateManager = () => {
  const [view, setView] = useState('list'); // list | create | edit | preview | tags
  const [selected, setSelected] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mergeTagPanelVisible, setMergeTagPanelVisible] = useState(false);
  const [mergeTagDrag, setMergeTagDrag] = useState(null);
  const builderRef = useRef();
  const [saveAsModalVisible, setSaveAsModalVisible] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const [saveAsTemplate, setSaveAsTemplate] = useState(null);

  // Fetch templates on mount
  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dynamicApi.getAll(API_ENDPOINT);
      setTemplates(res.data || []);
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.response?.data?.message || 'Failed to load templates';
      setError(errorMessage);
    }
    setLoading(false);
  };

  const handleCreate = () => {
    setSelected(null);
    setView('create');
  };
  const handleEdit = (record) => {
    setSelected(record);
    setView('edit');
  };
  const handlePreview = (record) => {
    setSelected(record);
    setView('preview');
  };
  const handleDelete = async (record) => {
    Modal.confirm({
      title: 'Delete Template',
      content: `Are you sure you want to delete "${record.name}"?`,
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await dynamicApi.delete('email-template/templates', record.id);
          message.success('Template deleted');
          setSelected(null);
          setView('list');
          fetchTemplates();
        } catch (err) {
          message.error('Failed to delete template');
        }
      }
    });
  };
  const handleBack = () => {
    setSelected(null);
    setView('list');
    fetchTemplates();
  };
  const handleTags = () => setView('tags');

  // Save handler for Builder (create/edit)
  const handleSaveTemplate = async (data, mode) => {
    // Transform blocks to HTML for body_content
    const blocksToHtml = (blocks) => {
      return blocks.map(block => {
        switch (block.type) {
          case 'text':
            return `<div style="font-size:${block.fontSize || 16}px;color:${block.color || '#222'};text-align:${block.align || 'left'};font-family:${block.fontFamily || 'Arial'};${block.bold ? 'font-weight:bold;' : ''}${block.italic ? 'font-style:italic;' : ''}${block.underline ? 'text-decoration:underline;' : ''}">${block.content || ''}</div>`;
          case 'image':
            return block.src ? `<img src="${block.src}" alt="${block.alt || ''}" style="max-width:100%;width:${block.width || 300}px;margin:12px 0;" />` : '';
          case 'button':
            return `<div style="margin:16px 0;"><a href="${block.url || '#'}" style="background:${block.color || '#1677ff'};color:${block.textColor || '#fff'};padding:8px 20px;border-radius:${block.borderRadius || 4}px;text-decoration:none;font-weight:${block.bold ? 'bold' : 500};font-family:${block.fontFamily || 'Arial'};font-size:${block.fontSize || 16}px;${block.italic ? 'font-style:italic;' : ''}${block.underline ? 'text-decoration:underline;' : ''}">${block.label || 'Button'}</a></div>`;
          case 'divider':
            return '<hr style="margin:18px 0;border:0;border-top:1px solid #eee;" />';
          default:
            return '';
        }
      }).join('');
    };
    const payload = {
      ...data,
      body_content: blocksToHtml(data.blocks || []),
    };
    try {
      if (mode === 'create') {
        await dynamicApi.create(API_ENDPOINT, payload);
        message.success('Template created');
      } else if (mode === 'edit' && selected) {
        await dynamicApi.update(API_EDITENDPOINT, selected.id, payload);
        message.success('Template updated');
      }
      handleBack();
    } catch (err) {
      // Show specific backend error message if available
      const errorMessage = err.response?.data?.detail || err.response?.data?.message || 'Failed to save template';
      message.error(errorMessage);
    }
  };

  // Handler to insert a tag into the Builder
  const handleInsertTag = (tag) => {
    if (builderRef.current && builderRef.current.insertMergeTag) {
      builderRef.current.insertMergeTag(tag);
      setMergeTagPanelVisible(false);
      message.success('Tag inserted!');
    }
  };

  const handleMergeTagDragStart = (tag) => setMergeTagDrag(tag);
  const handleMergeTagDragEnd = () => setMergeTagDrag(null);

  const handleSaveAs = (template) => {
    setSaveAsTemplate(template);
    setSaveAsName(template.name + ' (Copy)');
    setSaveAsModalVisible(true);
  };

  const handleSaveAsSubmit = async () => {
    if (!saveAsName.trim()) {
      message.error('Please enter a new template name');
      return;
    }
    try {
      await dynamicApi.create(API_ENDPOINT + 'copy', {
        source_template_id: saveAsTemplate.id,
        new_name: saveAsName,
      });
      message.success('Template copied!');
      setSaveAsModalVisible(false);
      fetchTemplates();
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.response?.data?.message || 'Failed to copy template';
      message.error(errorMessage);
    }
  };

  const columns = [
    { 
      title: 'Name', 
      dataIndex: 'name', 
      key: 'name',
      render: (text, record) => (
        <span>
          {text}
          {record.is_default && (
            <span style={{ 
              marginLeft: 8, 
              padding: '2px 6px', 
              backgroundColor: '#1890ff', 
              color: 'white', 
              borderRadius: 4, 
              fontSize: '12px' 
            }}>
              Default
            </span>
          )}
        </span>
      )
    },
    { title: 'Subject', dataIndex: 'subject', key: 'subject' },
    { 
      title: 'Type', 
      dataIndex: 'template_type', 
      key: 'template_type',
      render: (text) => text ? text.charAt(0).toUpperCase() + text.slice(1) : 'General'
    },
    { 
      title: 'Last Updated', 
      dataIndex: 'last_update_date', 
      key: 'updated',
      render: (text) => text ? new Date(text).toLocaleDateString() : '-'
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <>
          <Button icon={<EyeOutlined />} onClick={() => handlePreview(record)} style={{ marginRight: 8 }} />
          <Button icon={<EditOutlined />} onClick={() => handleEdit(record)} style={{ marginRight: 8 }} />
          <Button icon={<CopyOutlined />} onClick={() => handleSaveAs(record)} style={{ marginRight: 8 }} />
          <Button 
            icon={<DeleteOutlined />} 
            danger 
            onClick={() => handleDelete(record)}
            disabled={record.is_default}
            title={record.is_default ? 'Cannot delete default template' : 'Delete template'}
          />
        </>
      ),
    },
  ];

  return (
    <Card title="Email Templates" extra={<Button icon={<PlusOutlined />} type="primary" onClick={handleCreate}>Create</Button>}>
      {loading ? <Spin /> : error ? <div style={{ color: 'red' }}>{error}</div> : null}
      {view === 'list' && !loading && !error && (
        <>
          <Table dataSource={templates} columns={columns} rowKey="id" pagination={false} />
          <Button style={{ marginTop: 16 }} onClick={handleTags}>Manage Merge Tags</Button>
        </>
      )}
      {view === 'create' && (
        <>
          <Button style={{ marginBottom: 8 }} onClick={() => setMergeTagPanelVisible(v => !v)}>
            {mergeTagPanelVisible ? 'Hide Merge Tags' : 'Show Merge Tags'}
          </Button>
          {mergeTagPanelVisible && <MergeTagManager onInsertTag={handleInsertTag} onMergeTagDragStart={handleMergeTagDragStart} onMergeTagDragEnd={handleMergeTagDragEnd} />}
          <Builder ref={builderRef} mode="create" onBack={handleBack} onSave={data => handleSaveTemplate(data, 'create')} mergeTagDrag={mergeTagDrag} />
        </>
      )}
      {view === 'edit' && (
        <>
          <Button style={{ marginBottom: 8 }} onClick={() => setMergeTagPanelVisible(v => !v)}>
            {mergeTagPanelVisible ? 'Hide Merge Tags' : 'Show Merge Tags'}
          </Button>
          {mergeTagPanelVisible && <MergeTagManager onInsertTag={handleInsertTag} onMergeTagDragStart={handleMergeTagDragStart} onMergeTagDragEnd={handleMergeTagDragEnd} />}
          <Builder ref={builderRef} mode="edit" template={selected} onBack={handleBack} onSave={data => handleSaveTemplate(data, 'edit')} mergeTagDrag={mergeTagDrag} />
        </>
      )}
      {view === 'preview' && (
        <Modal
          open={true}
          onCancel={handleBack}
          footer={[
            <Button key="back" onClick={handleBack}>
              Back
            </Button>
          ]}
          width={800}
        >
          <Builder 
            mode="preview" 
            template={{
              ...selected,
              blocks: Array.isArray(selected?.blocks) && selected.blocks.length > 0
                ? selected.blocks
                : (selected?.body_content
                    ? [{
                        id: 'fallback',
                        type: 'text',
                        content: selected.body_content,
                        fontSize: 16,
                        color: '#222',
                        align: 'left'
                      }]
                    : [])
            }}
          />
        </Modal>
      )}
      {view === 'tags' && (
        <MergeTagManager />
      )}
      <Modal
        title="Save As New Template"
        open={saveAsModalVisible}
        onOk={handleSaveAsSubmit}
        onCancel={() => setSaveAsModalVisible(false)}
      >
        <Input
          value={saveAsName}
          onChange={e => setSaveAsName(e.target.value)}
          placeholder="Enter new template name"
        />
      </Modal>
    </Card>
  );
};

export default EmailTemplateManager; 
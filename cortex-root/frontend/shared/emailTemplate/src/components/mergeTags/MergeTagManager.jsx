import React, { useState, useEffect } from 'react';
import { Card, Button, Modal, Form, Input, List, message, Spin, Popconfirm, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, CopyOutlined } from '@ant-design/icons';
import dynamicApi from '@/services/dynamicApi';
import { getMenuPermissions } from '@/utils/jwtUtils';

const MergeTagManager = ({ onInsertTag, onMergeTagDragStart, onMergeTagDragEnd }) => {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTag, setEditingTag] = useState(null);
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const menuData = sessionStorage.getItem('menuData');
    if (menuData) {
      const menu = JSON.parse(menuData);
      setMenuId(menu.id);
    }
    fetchTags();
  }, []);

  const fetchTags = async () => {
    setLoading(true);
    setError(null);
    const previousMenuData = sessionStorage.getItem('menuData');
    const perms = getMenuPermissions(menuId);
    if (menuId && perms) {
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: perms.api_endpoint
      }));
    }
    try {
      const res = await dynamicApi.getAll('/email-template/merge-tags/');
      setTags(res.data || []);
    } catch (err) {
      setError('Failed to load merge tags');
    }
    if (previousMenuData) {
      sessionStorage.setItem('menuData', previousMenuData);
    } else {
      sessionStorage.removeItem('menuData');
    }
    setLoading(false);
  };

  const openAddModal = () => {
    setEditingTag(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEditModal = (tag) => {
    setEditingTag(tag);
    form.setFieldsValue({
      tag_name: tag.tag_name,
      display_name: tag.display_name,
      description: tag.description,
      data_source: tag.data_source,
      default_value: tag.default_value
    });
    setModalVisible(true);
  };

  const handleDelete = async (tag) => {
    setLoading(true);
    const previousMenuData = sessionStorage.getItem('menuData');
    const perms = getMenuPermissions(menuId);
    if (menuId && perms) {
      sessionStorage.setItem('menuData', JSON.stringify({
        id: menuId,
        api_endpoint: perms.api_endpoint
      }));
    }
    try {
      await dynamicApi.delete('/email-template/merge-tags', tag.id);
      message.success('Merge tag deleted');
      fetchTags();
    } catch (err) {
      message.error('Failed to delete merge tag');
    }
    if (previousMenuData) {
      sessionStorage.setItem('menuData', previousMenuData);
    } else {
      sessionStorage.removeItem('menuData');
    }
    setLoading(false);
  };

  const handleModalOk = async () => {
    try {
      setSaving(true);
      const values = await form.validateFields();
      const previousMenuData = sessionStorage.getItem('menuData');
      const perms = getMenuPermissions(menuId);
      if (menuId && perms) {
        sessionStorage.setItem('menuData', JSON.stringify({
          id: menuId,
          api_endpoint: perms.api_endpoint
        }));
      }
      if (editingTag) {
        await dynamicApi.update('/email-template/merge-tags', editingTag.id, values);
        message.success('Merge tag updated');
      } else {
        await dynamicApi.create('/email-template/merge-tags/', values);
        message.success('Merge tag created');
      }
      setModalVisible(false);
      fetchTags();
      if (previousMenuData) {
        sessionStorage.setItem('menuData', previousMenuData);
      } else {
        sessionStorage.removeItem('menuData');
      }
    } catch (err) {
      message.error('Failed to save merge tag');
    } finally {
      setSaving(false);
    }
  };

  const handleModalCancel = () => {
    setModalVisible(false);
    setEditingTag(null);
    form.resetFields();
  };

  const handleCopy = (tag) => {
    navigator.clipboard.writeText(`{{${tag.tag_name}}}`);
    message.success('Tag copied to clipboard');
  };

  return (
    <Card title="Merge Tag Manager" extra={<Button icon={<PlusOutlined />} type="primary" onClick={openAddModal}>Add Tag</Button>}>
      {loading ? <Spin /> : error ? <div style={{ color: 'red' }}>{error}</div> : null}
      <List
        bordered
        dataSource={tags}
        renderItem={tag => (
          <List.Item
            draggable
            onDragStart={e => {
              if (onMergeTagDragStart) onMergeTagDragStart(`{{${tag.tag_name}}}`);
              e.dataTransfer.setData('text/plain', `{{${tag.tag_name}}}`);
            }}
            onDragEnd={onMergeTagDragEnd}
            actions={[
              onInsertTag && <Tooltip title="Insert tag"><Button icon={<CopyOutlined />} onClick={() => onInsertTag(`{{${tag.tag_name}}}`)} /></Tooltip>,
              <Tooltip title="Copy tag"><Button icon={<CopyOutlined />} onClick={() => handleCopy(tag)} /></Tooltip>,
              <Tooltip title="Edit"><Button icon={<EditOutlined />} onClick={() => openEditModal(tag)} /></Tooltip>,
              <Popconfirm title="Delete this tag?" onConfirm={() => handleDelete(tag)} okText="Delete" cancelText="Cancel">
                <Button icon={<DeleteOutlined />} danger />
              </Popconfirm>
            ].filter(Boolean)}
          >
            <div>
              <strong>{`{{${tag.tag_name}}}`}</strong> <span style={{ color: '#888' }}>{tag.display_name}</span>
              <div style={{ fontSize: 12, color: '#888' }}>{tag.description}</div>
            </div>
          </List.Item>
        )}
        locale={{ emptyText: 'No merge tags yet.' }}
      />
      <Modal
        title={editingTag ? 'Edit Merge Tag' : 'Add Merge Tag'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        confirmLoading={saving}
        destroyOnClose
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="tag_name" label="Tag Name" rules={[{ required: true, message: 'Tag name is required' }]}
            extra="No spaces or special characters. Use underscores if needed.">
            <Input placeholder="e.g. user_name" disabled={!!editingTag} />
          </Form.Item>
          <Form.Item name="display_name" label="Display Name" rules={[{ required: true, message: 'Display name is required' }]}> 
            <Input placeholder="e.g. User Name" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea placeholder="Description of what this tag is for" />
          </Form.Item>
          <Form.Item name="data_source" label="Data Source">
            <Input placeholder="e.g. users table, API, etc." />
          </Form.Item>
          <Form.Item name="default_value" label="Default Value">
            <Input placeholder="e.g. John Doe" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default MergeTagManager; 